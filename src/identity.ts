import { createRemoteJWKSet, jwtVerify } from 'jose';

const LOCAL = new Set(['localhost', '127.0.0.1']);

export const isAllowed = (env: Cloudflare.Env, email: string) =>
  env.ALLOWED_EMAILS.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean).includes(email.toLowerCase());

// Who is at the browser. Cloudflare Access must protect /authorize in production.
export async function browserEmail(request: Request, env: Cloudflare.Env): Promise<string | null> {
  if (env.DEV_EMAIL && LOCAL.has(new URL(request.url).hostname)) return env.DEV_EMAIL;
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return null;
  try {
    const keys = createRemoteJWKSet(new URL(`${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`));
    const { payload } = await jwtVerify(token, keys, { issuer: env.ACCESS_TEAM_DOMAIN, audience: env.ACCESS_AUD });
    return typeof payload.email === 'string' ? payload.email : null;
  } catch {
    return null;
  }
}
