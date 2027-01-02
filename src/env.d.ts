declare module '*.mdoc' { const text: string; export default text; }
declare namespace Cloudflare {
  interface Env {
    OAUTH_KV: KVNamespace;
    PUBLIC_URL: string;
    ALLOWED_EMAILS: string;
    ACCESS_TEAM_DOMAIN?: string;
    ACCESS_AUD?: string;
    DEV_EMAIL?: string;
    FIXTURES?: string;
    GITHUB_APP_ID?: string;
    GITHUB_INSTALLATION_ID?: string;
    GITHUB_PRIVATE_KEY?: string;
    GITHUB_REPO?: string;
    GITHUB_BRANCH?: string;
  }
}
