import { importPKCS8, SignJWT } from 'jose';
import sample from '../example/content/src/content/docs/getting-started.mdoc';

export interface Repo {
  list(dir: string): Promise<string[]>;
  read(path: string): Promise<string | null>;
}

const fixtures: Record<string, string> = { 'src/content/docs/getting-started.mdoc': sample };

export const fixtureRepo: Repo = {
  list: async (dir) => Object.keys(fixtures).filter((p) => p.startsWith(`${dir}/`)).map((p) => p.slice(dir.length + 1)),
  read: async (path) => fixtures[path] ?? null,
};

export function githubRepo(env: Cloudflare.Env): Repo {
  const { GITHUB_APP_ID, GITHUB_INSTALLATION_ID, GITHUB_PRIVATE_KEY, GITHUB_REPO, GITHUB_BRANCH = 'main' } = env;
  if (!GITHUB_APP_ID || !GITHUB_INSTALLATION_ID || !GITHUB_PRIVATE_KEY || !GITHUB_REPO) throw new Error('GitHub App is not configured');
  let token: Promise<string> | undefined;

  const call = async (url: string, auth: string, init: RequestInit = {}, accept = 'application/vnd.github+json') =>
    fetch(`https://api.github.com${url}`, {
      ...init,
      headers: { authorization: `Bearer ${auth}`, accept, 'user-agent': 'keystatic-mcp', 'x-github-api-version': '2022-11-28' },
    });

  const installationToken = async () => {
    const key = await importPKCS8(GITHUB_PRIVATE_KEY, 'RS256');
    const now = Math.floor(Date.now() / 1000);
    const jwt = await new SignJWT({}).setProtectedHeader({ alg: 'RS256' }).setIssuer(GITHUB_APP_ID)
      .setIssuedAt(now - 60).setExpirationTime(now + 540).sign(key);
    const res = await call(`/app/installations/${GITHUB_INSTALLATION_ID}/access_tokens`, jwt, { method: 'POST' });
    if (!res.ok) throw new Error(`GitHub auth failed (${res.status})`);
    return (await res.json<{ token: string }>()).token;
  };

  const contents = async (path: string, accept?: string) => {
    const res = await call(`/repos/${GITHUB_REPO}/contents/${path}?ref=${encodeURIComponent(GITHUB_BRANCH)}`, await (token ??= installationToken()), {}, accept);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`GitHub read failed (${res.status})`);
    return res;
  };

  return {
    async list(dir) {
      const res = await contents(dir);
      if (!res) return [];
      return (await res.json<{ name: string; type: string }[]>()).filter((f) => f.type === 'file').map((f) => f.name);
    },
    async read(path) {
      const res = await contents(path, 'application/vnd.github.raw+json');
      return res ? res.text() : null;
    },
  };
}
