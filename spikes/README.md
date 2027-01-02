# Phase 0 spikes

Mock docs-site config, run in the local Workers runtime (`npm i && npx wrangler dev`).

## 1. Config to JSON Schema: works, with a workaround

- `keystatic.config.ts` bundles into a Worker unchanged.
- Field objects do not expose their type. `src/schema.ts` infers it by probing `parse()`. This is tied to Keystatic internals, so pin the version.
- `parse()` and `validate()` enforce limits at runtime; limits are not in the generated schema.
- Server and worker builds of Keystatic stub out the content field and some defaults. Do not depend on them.
- Not covered: assets, objects, blocks, relationships, conditionals.

## 2. Markdoc round-trip: works if the body is never re-serialized

- `Markdoc.format(Markdoc.parse(x))` does not reproduce the input.
- `src/entry.ts` edits only changed frontmatter keys and passes the body through. Markdoc is used to reject broken bodies.
- A changed body is written as the model sent it. Keystatic's editor may reformat it on its next save.

## Still open

- A real site config with custom components.
- Spike 3: OAuth stub connected to two MCP clients.
