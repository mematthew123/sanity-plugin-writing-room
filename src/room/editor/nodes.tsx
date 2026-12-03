import {
  defineAnnotation,
  defineBlockObject,
  defineContainer,
  defineDecorator,
  defineTextBlock,
  type EditorSchema,
  type TextBlockRenderProps,
} from '@portabletext/editor'
import {CaptionLine} from './blocks/Caption'
import {CodeBlock, CodeLine} from './blocks/CodeBlock'
import {EmbedBlock} from './blocks/EmbedBlock'
import {ImageBlock} from './blocks/ImageBlock'
import {SectionBreak} from './blocks/SectionBreak'
import {UnknownBlock} from './blocks/UnknownBlock'
import {ROOM_BLOCK_NAMES, ROOM_BLOCKS} from './allows'
import {CAPTION_FIELD, captionInPlace} from './caption'
import {CODE_LINES_FIELD} from './code-block'

function TextBlock({attributes: pteAttributes, children, node}: TextBlockRenderProps) {
  const attributes = {...pteAttributes, 'data-calm-block': node._key}
  if (node.listItem) {
    return (
      <div {...attributes} data-list-item={node.listItem} data-level={node.level ?? 1}>
        {children}
      </div>
    )
  }
  switch (node.style) {
    case 'h2':
      return <h2 {...attributes}>{children}</h2>
    case 'h3':
      return <h3 {...attributes}>{children}</h3>
    case 'blockquote':
      return <blockquote {...attributes}>{children}</blockquote>
    default:
      return <p {...attributes}>{children}</p>
  }
}

const knownNodes = [
  defineTextBlock({type: 'block', render: (props) => <TextBlock {...props} />}),
  defineDecorator({type: 'strong', render: ({children}) => <strong>{children}</strong>}),
  defineDecorator({type: 'em', render: ({children}) => <em>{children}</em>}),
  defineAnnotation({
    type: 'link',
    // A span, not an anchor: links shouldn't navigate away mid-sentence.
    render: ({annotation, children}) => (
      <span data-link title={typeof annotation.href === 'string' ? annotation.href : undefined}>
        {children}
      </span>
    ),
  }),
  // A container: its lines are text blocks of their own, written in place.
  ...ROOM_BLOCKS.codeBlock.map((type) =>
    defineContainer({
      type,
      arrayField: CODE_LINES_FIELD,
      render: (props) => <CodeBlock {...props} />,
      of: [defineTextBlock({type: 'block', render: (props) => <CodeLine {...props} />})],
    }),
  ),
  ...ROOM_BLOCKS.sectionBreak.map((type) =>
    defineBlockObject({type, render: (props) => <SectionBreak {...props} />}),
  ),
]

const captionLine = defineTextBlock({type: 'block', render: (props) => <CaptionLine {...props} />})

/**
 * An image or an Embed. Where the body stores its caption as text blocks it is a container, and
 * the caption is written in place; a Studio's own type with a string caption keeps its input.
 */
function captioned(
  schema: EditorSchema,
  type: string,
  Block: typeof ImageBlock | typeof EmbedBlock,
) {
  return captionInPlace(schema, type)
    ? defineContainer({
        type,
        arrayField: CAPTION_FIELD,
        render: (props) => <Block {...props} captionInPlace />,
        of: [captionLine],
      })
    : defineBlockObject({type, render: (props) => <Block {...props} />})
}

/** Unknown block types get a placeholder so they keep their place. Memoise on the schema. */
export function bodyNodes(schema: EditorSchema) {
  const unknown = schema.blockObjects
    .filter((block) => block.name !== 'image' && !ROOM_BLOCK_NAMES.has(block.name))
    .map((block) => {
      const title = block.title ?? block.name
      return defineBlockObject({
        type: block.name,
        render: (props) => <UnknownBlock {...props} title={title} />,
      })
    })
  // Each room block is known by two names, and a body rarely has both.
  const has = new Set(schema.blockObjects.map((block) => block.name))
  const known = [
    ...knownNodes,
    captioned(schema, 'image', ImageBlock),
    ...ROOM_BLOCKS.embed.map((type) => captioned(schema, type, EmbedBlock)),
  ].filter(
    (node) => (node.kind !== 'container' && node.kind !== 'blockObject') || has.has(node.type),
  )
  return [...known, ...unknown]
}
