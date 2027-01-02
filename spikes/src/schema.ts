// Keystatic does not expose field types as data, so infer them by probing parse().
type Field = any;
const accepts = (f: Field, v: unknown) => {
  try { const p = f.parse(v); f.validate?.(p); return true; } catch { return false; }
};

export function fieldSchema(f: Field): Record<string, unknown> | null {
  if (f.kind === 'array') { const items = fieldSchema(f.element); return items && { type: 'array', items }; }
  if (f.kind !== 'form' || f.formKind === 'asset' || f.formKind === 'content') return null;
  const base = { title: f.label };
  if (f.options) return { ...base, type: 'string', enum: f.options.map((o: any) => o.value) };
  // text and slug fields share formKind 'slug'; both are strings.
  if (f.formKind === 'slug') return { ...base, type: 'string' };
  if (accepts(f, true)) return { ...base, type: 'boolean' };
  if (accepts(f, 7)) return { ...base, type: accepts(f, 7.5) ? 'number' : 'integer' };
  if (accepts(f, '2026-01-02') && !accepts(f, 'abc')) return { ...base, type: 'string', format: 'date' };
  return null;
}

// Limits (max length, min) are only enforced at runtime, by the field itself.
export function checkField(f: Field, name: string, value: unknown, isSlug: boolean): string | null {
  try {
    if (f.kind === 'array') {
      if (!Array.isArray(value)) return `${name}: must be an array`;
      return value.map((v) => checkField(f.element, name, v, false)).find(Boolean) ?? null;
    }
    const parsed = isSlug ? f.parse(value, { slug: 'x' }) : f.parse(value);
    f.validate?.(parsed, { slug: 'x' });
    return null;
  } catch (e: any) { return `${name}: ${e.message}`; }
}
