import {CodeBlockIcon} from '@sanity/icons/CodeBlock'
import {defineArrayMember, defineField, defineType} from 'sanity'
import {linesToCode} from '../../code-lines'
import {CodeLinesInput} from './CodeLinesInput'

export const CODE_LANGUAGES = [
  {title: 'Plain text', value: 'text'},
  {title: 'JavaScript', value: 'javascript'},
  {title: 'TypeScript', value: 'typescript'},
  {title: 'HTML', value: 'html'},
  {title: 'CSS', value: 'css'},
  {title: 'Python', value: 'python'},
  {title: 'Shell', value: 'shell'},
]

export const codeBlock = defineType({
  name: 'codeBlock',
  title: 'Code Block',
  type: 'object',
  icon: CodeBlockIcon,
  fields: [
    defineField({
      name: 'lines',
      title: 'Code',
      type: 'array',
      // One plain text block per line: the room writes code in place, and nothing but text fits.
      of: [
        defineArrayMember({
          type: 'block',
          styles: [{title: 'Code', value: 'normal'}],
          lists: [],
          marks: {decorators: [], annotations: []},
        }),
      ],
      components: {input: CodeLinesInput},
      validation: (rule) =>
        rule.custom((lines) => (linesToCode(lines).trim() ? true : 'This Code Block is empty.')).warning(),
    }),
    defineField({
      name: 'language',
      type: 'string',
      options: {list: CODE_LANGUAGES},
      initialValue: 'text',
    }),
  ],
  preview: {
    select: {lines: 'lines', language: 'language'},
    prepare({lines, language}) {
      return {
        title: linesToCode(lines).split('\n').find((line: string) => line.trim()) || 'Empty Code Block',
        subtitle: CODE_LANGUAGES.find((l) => l.value === language)?.title ?? 'Code',
      }
    },
  },
})
