import { parse } from 'yaml';
import config from '../example/keystatic.config';
import type { Repo } from './repo';

const SLUG = /^[a-z0-9][a-z0-9_-]*$/i;
const FRONTMATTER = /^---\r?\n([\s\S]*?\r?\n)---\r?\n/;
const collections = config.collections as unknown as Record<string, { path: string; format?: { contentField?: string } }>;

export const collectionNames = Object.keys(collections);

// v0.1 supports `dir/*` collections with a Markdoc content field.
function directory(name: string) {
  const c = Object.hasOwn(collections, name) ? collections[name] : undefined;
  if (!c) throw new Error(`Unknown collection: ${name}`);
  if (!c.path.endsWith('/*') || c.path.slice(0, -2).includes('*') || !c.format?.contentField) {
    throw new Error(`Collection layout not supported yet: ${name}`);
  }
  return c.path.slice(0, -2);
}

export async function listEntries(repo: Repo, collection: string) {
  const files = await repo.list(directory(collection));
  return files.filter((f) => f.endsWith('.mdoc')).map((f) => f.slice(0, -5)).filter((s) => SLUG.test(s)).sort();
}

export async function getEntry(repo: Repo, collection: string, slug: string) {
  const dir = directory(collection);
  if (!SLUG.test(slug)) throw new Error('Invalid slug');
  const source = await repo.read(`${dir}/${slug}.mdoc`);
  if (source === null) throw new Error(`No entry "${slug}" in ${collection}`);
  const m = source.match(FRONTMATTER);
  if (!m) throw new Error('Entry has no frontmatter');
  return { slug, fields: parse(m[1]) as Record<string, unknown>, body: source.slice(m[0].length) };
}
