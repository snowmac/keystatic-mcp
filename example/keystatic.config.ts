// Mock config for this tool's own docs site.
import { config, collection, fields } from '@keystatic/core';

export default config({
  storage: { kind: 'github', repo: 'example/docs-site' },
  collections: {
    docs: collection({
      label: 'Docs',
      slugField: 'title',
      path: 'src/content/docs/*',
      format: { contentField: 'content' },
      schema: {
        title: fields.slug({ name: { label: 'Title', validation: { isRequired: true } } }),
        summary: fields.text({ label: 'Summary', multiline: true, validation: { length: { max: 160 } } }),
        order: fields.integer({ label: 'Order', validation: { min: 0 } }),
        section: fields.select({
          label: 'Section',
          options: [{ label: 'Guide', value: 'guide' }, { label: 'Reference', value: 'reference' }],
          defaultValue: 'guide',
        }),
        draft: fields.checkbox({ label: 'Draft', defaultValue: false }),
        updated: fields.date({ label: 'Updated' }),
        tags: fields.array(fields.text({ label: 'Tag' }), { label: 'Tags' }),
        cover: fields.image({ label: 'Cover', directory: 'public/images/docs', publicPath: '/images/docs/' }),
        content: fields.markdoc({ label: 'Content' }),
      },
    }),
  },
});
