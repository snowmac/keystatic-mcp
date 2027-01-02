import { AuthorizationError, type OAuthHelpers } from '@cloudflare/workers-oauth-provider';
import { browserEmail, isAllowed } from './identity';

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export default {
  async fetch(request: Request, env: Cloudflare.Env & { OAUTH_PROVIDER: OAuthHelpers }): Promise<Response> {
    if (new URL(request.url).pathname !== '/authorize') return new Response('Not found', { status: 404 });
    const email = await browserEmail(request, env);
    if (!email || !isAllowed(env, email)) return new Response('Not allowed', { status: 403 });
    const oauth = env.OAUTH_PROVIDER;
    try {
      if (request.method === 'GET') {
        const auth = await oauth.parseAuthRequest(request);
        const info = await oauth.describeConsent(auth);
        const { handle, headers } = await oauth.beginConsent(auth);
        headers.set('content-type', 'text/html; charset=utf-8');
        // redirectUri is shown in full: the client name is chosen by the client.
        return new Response(`<!doctype html><meta name="viewport" content="width=device-width">
<title>Connect to your site</title>
<p>Signed in as ${escape(email)}.</p>
<p>Allow access to your site's content? Tokens go to <b>${escape(info.redirectHost)}</b><br>${escape(info.redirectUri)}</p>
<form method="post"><input type="hidden" name="handle" value="${escape(handle)}">
<button name="decision" value="allow">Allow</button> <button name="decision" value="deny">Deny</button></form>`, { headers });
      }
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
      const form = await request.formData();
      const handle = String(form.get('handle') ?? '');
      if (form.get('decision') !== 'allow') {
        const denied = await oauth.denyConsent(request, handle);
        return new Response(null, { status: 302, headers: denied.headers });
      }
      const approved = await oauth.approveConsent(request, handle);
      const { redirectTo } = await oauth.completeAuthorization({
        request: approved.request, userId: email, scope: approved.request.scope, metadata: {}, props: { email },
      });
      approved.headers.set('location', redirectTo);
      return new Response(null, { status: 302, headers: approved.headers });
    } catch (e) {
      if (e instanceof AuthorizationError) return new Response(e.description, { status: 400 });
      throw e;
    }
  },
};
