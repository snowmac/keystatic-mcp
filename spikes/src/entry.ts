import Markdoc from '@markdoc/markdoc';
import { parseDocument } from 'yaml';

const FRONTMATTER = /^---\r?\n([\s\S]*?\r?\n)---\r?\n/;

// Edit only the keys that change. The body is never re-serialized.
export function editEntry(source: string, fields: Record<string, unknown> = {}, body?: string) {
  const m = source.match(FRONTMATTER);
  if (!m) throw new Error('missing frontmatter');
  const rest = source.slice(m[0].length);
  const nextBody = body ?? rest;
  if (body !== undefined) {
    const errors = Markdoc.parse(body);
    const bad = [...errors.walk()].flatMap((n) => n.errors).filter((e) => e.level === 'critical' || e.level === 'error');
    if (bad.length) throw new Error(bad[0].message);
  }
  if (!Object.keys(fields).length) return source.slice(0, m[0].length) + nextBody;
  const doc = parseDocument(m[1]);
  for (const [k, v] of Object.entries(fields)) doc.set(k, v);
  return `---\n${doc.toString({ lineWidth: 0, flowCollectionPadding: false })}---\n${nextBody}`;
}
