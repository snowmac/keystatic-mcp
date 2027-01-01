# keystatic-mcp: spec, scope and plan

Draft, 2027-01-01.

## Summary

A self-hosted MCP server on Cloudflare Workers that lets a non-technical editor change a Keystatic site from a chat client. Every change is saved as a draft with a preview, and reaches production only after a person approves that exact revision in a browser. The first target stack is Astro, Keystatic and Cloudflare Pages.

## Scope

### In v0.1

- One Worker per site, with its content in one GitHub repository
- Reading, drafting, publishing and reverting Keystatic collections
- Markdoc body text and common field types
- One image per draft, added through an upload page
- OAuth sign-in with an email allowlist
- Clients: any that support remote MCP with write tools (plan eligibility varies by vendor)

### Out of v0.1

- Other CMSs
- Layout, component, code or configuration changes
- Deleting entries
- Hosted multi-tenant service, billing or admin dashboard
- Singletons and custom Markdoc components, unless the spikes show they are cheap

## Architecture

- **MCP endpoint:** Streamable HTTP, built with `createMcpHandler` from the Cloudflare Agents SDK
- **Auth:** the Worker is its own authorization server using `workers-oauth-provider`, with an upstream identity login. Client ID Metadata Documents preferred, Dynamic Client Registration as fallback
- **Repository access:** a GitHub App installed on one repository (contents and pull requests write, checks and deployments read). Credentials stay server-side
- **Schema:** the site's `keystatic.config.ts` is bundled into the Worker and converted to JSON Schema at build time
- **Drafts:** one branch and one pull request per draft
- **Previews:** the branch deployment from Cloudflare Pages

## Tools

| Tool | Purpose | Writes |
| --- | --- | --- |
| `list_entries` | List collections and entries | No |
| `get_entry` | Read one entry | No |
| `save_draft` | Validate and commit to a draft branch; return draft ID and upload link | Draft only |
| `get_draft` | Return build status, preview URL, revision and approval link | No |
| `publish` | Request publication of a revision and return the approval link. Does not merge | No production change |
| `list_revisions` | List earlier published versions | No |
| `revert` | Create a draft that restores an earlier version | Draft only |

`get_draft` is separate because a preview build takes time. Unpublished drafts expire and their branches are removed.

## Publish flow

1. The editor asks for a change in chat.
2. `save_draft` validates it and commits to a draft branch.
3. The preview builds. `get_draft` returns the preview URL and approval link.
4. The editor opens the approval page, signs in, and reviews the diff and preview.
5. Clicking Publish merges the reviewed revision.

The merge is refused if the draft changed after the page loaded, if the build failed, or if the same files changed on the production branch since the draft was made. A revert follows the same flow.

## Security requirements

- Publication needs a signed-in browser session and a CSRF-protected POST
- Writes are limited to configured content and image paths; path traversal and unknown fields are rejected
- Repository content is untrusted data and could carry instructions to the model; human approval limits the damage
- Access tokens are checked for audience, expiry and scope
- Image uploads have a size cap and a file signature check, allow JPEG, PNG and WebP only, and have EXIF data removed
- Pages preview URLs are public by default; document this and support gating with Cloudflare Access
- Every publish and revert records approver, time and commit

## Testing

- Reading and saving an unchanged Markdoc entry produces no diff
- Schema validation for each supported field type
- Path restrictions
- Publish refusal on failed build, changed revision or conflicting production change
- Auth: expired token, wrong audience, email not allowlisted
- End to end against a public demo repository

## Plan

### Phase 0: spikes

- Bundle a real `keystatic.config.ts` into a Worker and generate JSON Schema
- Round-trip Markdoc entries without changing formatting
- Connect an OAuth stub server to two MCP clients with one dummy write tool

Exit: the first two pass. If the config cannot be bundled, generate the schema in the site's build step.

### Phase 1: read path

OAuth, GitHub App, `list_entries`, `get_entry`. Exit: an allowlisted user can read content from a chat client.

### Phase 2: drafts and publishing

`save_draft`, `get_draft`, approval page, `publish`. Exit: a text change goes from chat to the demo site and the refusal tests pass.

### Phase 3: revisions and images

`list_revisions`, `revert`, upload page. Exit: a photo can be added and a change undone.

### Phase 4: release

README with a 60-second demo, one-command deploy, demo site, and a design note on trade-offs. Exit: someone else can deploy it from the README alone.

## Open questions

- Which identity provider should editors sign in with?
- Which field types must v0.1 cover?
