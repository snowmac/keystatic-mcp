# keystatic-mcp

Self-hosted MCP server for editing [Keystatic](https://keystatic.com) sites from chat, with a preview and human approval before anything is published.

**Status:** early. The read path works locally (OAuth sign-in, `list_entries`, `get_entry`). Drafts and publishing are not built yet. It has not been deployed or tried with a real chat client. See [docs/SPEC.md](docs/SPEC.md).

## How it will work

1. An editor asks for a change in a chat client that supports remote MCP servers.
2. The server validates it against the site's Keystatic schema and commits it to a draft branch.
3. A preview deployment builds.
4. The editor signs in to an approval page, reviews the diff and preview, and publishes that exact revision.

An MCP access token alone cannot publish.

## Planned v0.1

- One Cloudflare Worker per site, one GitHub repository
- Read, draft, publish and revert Keystatic collections
- One image per draft through an upload page
- OAuth sign-in with an email allowlist

## License

[AGPL-3.0](LICENSE). If you modify this server and offer it to users over a network, you must make your source available to them.

## Run it locally

```sh
npm install
npm test        # type check, then the full OAuth and MCP flow against wrangler dev
```

## Configure a deployment (untested)

1. Replace the `example/keystatic.config` import in `src/content.ts` with your site's config. Only `dir/*` Markdoc collections work for now.
2. Create a GitHub App with read access to repository contents and install it on the one site repo. Convert its key to PKCS8: `openssl pkcs8 -topk8 -nocrypt -in app.pem -out app.pkcs8.pem`.
3. Put a Cloudflare Access application in front of `/authorize` only.
4. Set the vars `PUBLIC_URL`, `ALLOWED_EMAILS`, `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, `GITHUB_APP_ID`, `GITHUB_INSTALLATION_ID`, `GITHUB_REPO` (and `GITHUB_BRANCH` if not `main`), and the secret `GITHUB_PRIVATE_KEY`.

Never set `DEV_EMAIL` or `FIXTURES` in production.
