import {defineArrayMember, defineField} from 'sanity'

/** A link in the body or in a caption. */
export const link = defineArrayMember({
  name: 'link',
  type: 'object',
  fields: [
    defineField({
      name: 'href',
      title: 'Link',
      type: 'url',
      validation: (rule) =>
        rule
          .required()
          .uri({scheme: ['http', 'https', 'mailto']})
          .error('Links need a full web address, like https://example.com'),
    }),
  ],
})

/**
 * Text blocks, not a string: the room writes a caption in place, under what it describes. Plain
 * lines that take bold, italic and links, and nothing else.
 */
export const caption = defineField({
  name: 'caption',
  type: 'array',
  of: [
    defineArrayMember({
      type: 'block',
      styles: [{title: 'Caption', value: 'normal'}],
      lists: [],
      marks: {
        decorators: [
          {title: 'Bold', value: 'strong'},
          {title: 'Italic', value: 'em'},
        ],
        annotations: [link],
      },
    }),
  ],
})
