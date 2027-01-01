# keystatic-mcp

Self-hosted MCP server for editing [Keystatic](https://keystatic.com) sites from chat, with a preview and human approval before anything is published.

**Status:** design stage. There is no working code yet. See [docs/SPEC.md](docs/SPEC.md).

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
