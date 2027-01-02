// Full flow against `wrangler dev`: register, consent, PKCE token, MCP calls.
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';

const PORT = 8799, BASE = `http://localhost:${PORT}`, REDIRECT = 'http://localhost:9999/cb';

async function withServer(vars, run) {
  const args = ['wrangler', 'dev', '--port', String(PORT), ...Object.entries(vars).flatMap(([k, v]) => ['--var', `${k}:${v}`])];
  const child = spawn('npx', args, { detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; child.stdout.on('data', (d) => (log += d)); child.stderr.on('data', (d) => (log += d));
  try {
    for (let i = 0; ; i++) {
      try { await fetch(`${BASE}/.well-known/oauth-authorization-server`); break; }
      catch (e) { if (i > 60) throw new Error(log); await new Promise((r) => setTimeout(r, 500)); }
    }
    await run();
  } catch (e) { console.error(log.slice(-3000)); throw e; }
  finally { process.kill(-child.pid); await new Promise((r) => child.on('close', r)); }
}

async function register() {
  const res = await fetch(`${BASE}/oauth/register`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ client_name: '<b>test</b>', redirect_uris: [REDIRECT], token_endpoint_auth_method: 'none' }) });
  assert.equal(res.status, 201, await res.clone().text());
  return (await res.json()).client_id;
}

const authorizeUrl = (client_id, challenge) => `${BASE}/authorize?${new URLSearchParams({ response_type: 'code', client_id,
  redirect_uri: REDIRECT, state: 's1', code_challenge: challenge, code_challenge_method: 'S256', resource: `${BASE}/mcp` })}`;

async function signIn() {
  const client_id = await register();
  const verifier = randomBytes(32).toString('base64url');
  const url = authorizeUrl(client_id, createHash('sha256').update(verifier).digest('base64url'));
  const page = await fetch(url);
  assert.equal(page.status, 200, await page.clone().text());
  const handle = (await page.text()).match(/name="handle" value="([^"]+)"/)[1];
  const cookie = page.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  const body = new URLSearchParams({ handle, decision: 'allow' });
  const post = (headers) => fetch(url, { method: 'POST', body, headers, redirect: 'manual' });
  assert.equal((await post({})).status, 400, 'consent without the browser cookie must fail');
  const done = await post({ cookie });
  assert.equal(done.status, 302, await done.clone().text());
  const code = new URL(done.headers.get('location')).searchParams.get('code');
  const token = await fetch(`${BASE}/oauth/token`, { method: 'POST', body: new URLSearchParams({ grant_type: 'authorization_code',
    code, client_id, redirect_uri: REDIRECT, code_verifier: verifier, resource: `${BASE}/mcp` }) });
  assert.equal(token.status, 200, await token.clone().text());
  return (await token.json()).access_token;
}

async function rpc(token, method, params) {
  const res = await fetch(`${BASE}/mcp`, { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...(token && { authorization: `Bearer ${token}` }) } });
  const raw = await res.text();
  const data = raw.startsWith('{') ? raw : raw.split('\n').find((l) => l.startsWith('data:'))?.slice(5);
  return { status: res.status, body: data ? JSON.parse(data) : raw };
}

const base = { PUBLIC_URL: BASE, FIXTURES: '1', ALLOWED_EMAILS: 'editor@example.com' };

await withServer({ ...base, DEV_EMAIL: 'editor@example.com' }, async () => {
  assert.equal((await rpc(null, 'tools/list')).status, 401);
  assert.equal((await rpc('garbage', 'tools/list')).status, 401);
  const token = await signIn();
  const tools = await rpc(token, 'tools/list');
  assert.deepEqual(tools.body.result.tools.map((t) => t.name), ['list_entries', 'get_entry']);
  const call = async (name, args) => (await rpc(token, 'tools/call', { name, arguments: args })).body;
  const list = await call('list_entries', { collection: 'docs' });
  assert.deepEqual(JSON.parse(list.result.content[0].text), ['getting-started']);
  const entry = await call('get_entry', { collection: 'docs', slug: 'getting-started' });
  assert.equal(JSON.parse(entry.result.content[0].text).fields.title, 'Getting started');
  const traversal = await call('get_entry', { collection: 'docs', slug: '../../../secrets' });
  assert.equal(traversal.result.isError, true);
  console.log('ok: signed-in flow, reads, traversal rejected, CSRF');
});

await withServer({ ...base, DEV_EMAIL: 'stranger@example.com' }, async () => {
  const res = await fetch(authorizeUrl(await register(), 'x'.repeat(43)));
  assert.equal(res.status, 403);
  console.log('ok: unlisted email refused');
});

await withServer(base, async () => {
  const res = await fetch(authorizeUrl(await register(), 'x'.repeat(43)), { headers: { 'Cf-Access-Jwt-Assertion': 'forged' } });
  assert.equal(res.status, 403);
  console.log('ok: no verified identity refused');
});
