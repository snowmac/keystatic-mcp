import { env } from 'cloudflare:workers';
import { OAuthProvider } from '@cloudflare/workers-oauth-provider';
import { createMcpHandler } from 'agents/mcp/server';
import authorize from './authorize';
import { isAllowed } from './identity';
import { buildServer } from './mcp';
import { fixtureRepo, githubRepo } from './repo';

const api = {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext) {
    const { email } = ctx.props as { email: string };
    // Checked on every call, so removing an address takes effect at once.
    if (!isAllowed(env, email)) return new Response('Not allowed', { status: 403 });
    const repo = env.FIXTURES === '1' ? fixtureRepo : githubRepo(env);
    return createMcpHandler(() => buildServer(repo))(request, env, ctx);
  },
};

export default new OAuthProvider<Cloudflare.Env>({
  apiRoute: '/mcp',
  apiHandler: api,
  defaultHandler: authorize as ExportedHandler<Cloudflare.Env> & { fetch: any },
  authorizeEndpoint: '/authorize',
  tokenEndpoint: '/oauth/token',
  clientRegistrationEndpoint: '/oauth/register',
  clientIdMetadataDocumentEnabled: true,
  resourceMetadata: { resource: `${env.PUBLIC_URL}/mcp` },
});
