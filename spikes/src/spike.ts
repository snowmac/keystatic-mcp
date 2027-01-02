import Markdoc from '@markdoc/markdoc';
import config from '../keystatic.config';
import sample from '../content/getting-started.mdoc';
import { fieldSchema, checkField } from './schema';
import { editEntry } from './entry';

export default {
  fetch() {
    const docs: any = config.collections!.docs;
    const schema = Object.fromEntries(Object.entries(docs.schema).map(([k, f]) => [k, fieldSchema(f)]));
    const check = (k: string, v: unknown) => checkField(docs.schema[k], k, v, k === docs.slugField);
    const changed = editEntry(sample, { order: 2 });
    const diff = changed.split('\n').filter((l, i) => l !== sample.split('\n')[i]);
    let broken = null;
    try { editEntry(sample, {}, '{% callout %}\nunclosed'); } catch (e: any) { broken = e.message; }
    return Response.json({
      schema,
      rejects: [check('summary', 'x'.repeat(161)), check('order', -1), check('section', 'nope'), check('draft', 'yes'), check('updated', 'soon'), check('tags', [1])],
      accepts: [check('title', 'Hi'), check('summary', 'ok'), check('order', 3), check('section', 'reference'), check('tags', ['a'])],
      untouchedIsIdentical: editEntry(sample) === sample,
      oneFieldDiff: diff,
      brokenBody: broken,
      markdocFormatIsLossless: Markdoc.format(Markdoc.parse(sample)) === sample,
    });
  },
};
