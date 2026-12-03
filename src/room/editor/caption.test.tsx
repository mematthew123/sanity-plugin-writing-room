// @vitest-environment jsdom
import {type Editor, EditorProvider, PortableTextEditable, useEditor} from '@portabletext/editor'
import {BehaviorPlugin, NodePlugin} from '@portabletext/editor/plugins'
import {sanitySchemaToPortableTextSchema} from '@portabletext/sanity-bridge'
import {act, type ReactNode} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import {type ArraySchemaType, createSchema} from 'sanity'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {captionToText, textToCaption} from '../../caption'
import {schemaTypes} from '../../schema'
import {pasteLinkAsEmbed} from './behaviors'
import {
  captionBehaviors,
  captionInPlace,
  captionTypes,
  legacyCaptions,
  useLegacyCaptions,
} from './caption'
import {codeBlockBehaviors} from './code-block'
import {bodyNodes} from './nodes'

vi.mock('sanity', async (original) => ({
  ...(await original<typeof import('sanity')>()),
  useProjectId: () => 'p',
  useDataset: () => 'd',
}))

/** What the document holds, which can be behind what the editor has written. */
const sdk = vi.hoisted(() => ({body: undefined as unknown}))
vi.mock('@sanity/sdk-react', () => ({useDocument: () => ({data: sdk.body})}))

;(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true
// jsdom has no `isContentEditable`, and the editor ignores a key pressed outside editable text.
Object.defineProperty(HTMLElement.prototype, 'isContentEditable', {
  configurable: true,
  get(this: HTMLElement) {
    return this.closest('[contenteditable]')?.getAttribute('contenteditable') === 'true'
  },
})

const compiled = createSchema({
  name: 'test',
  types: [
    ...schemaTypes,
    {
      name: 'theirBody',
      type: 'array',
      of: [
        {type: 'block'},
        {name: 'image', type: 'image', fields: [{name: 'caption', type: 'string'}]},
      ],
    },
  ],
})
const schemaOf = (name: string) =>
  sanitySchemaToPortableTextSchema(compiled.get(name) as ArraySchemaType<unknown>)
const schema = schemaOf('body')
const nodes = bodyNodes(schema)

type Block = {_type: string; _key: string; [field: string]: unknown}

const paragraph = (key: string, text: string): Block => ({
  _type: 'block',
  _key: key,
  style: 'normal',
  markDefs: [],
  children: [{_type: 'span', _key: `${key}-span`, text, marks: []}],
})
const image = (key: string, caption?: string): Block => ({
  _type: 'image',
  _key: key,
  asset: {_type: 'reference', _ref: 'image-abc-1x1-png'},
  alt: 'A desk',
  ...(caption === undefined ? {} : {caption: textToCaption(caption, () => `${key}-caption`)}),
})

let root: Root | undefined
let host: HTMLElement | undefined
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
})

/** Rewrites the captions the document still holds as a string. */
function Migrate() {
  useLegacyCaptions({documentId: 'd', documentType: 'post'}, 'body', schema, false)
  return null
}

async function room(initialValue: Block[], inside?: ReactNode) {
  let editor!: Editor
  function Inside() {
    editor = useEditor()
    return null
  }
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await act(async () => {
    root!.render(
      <EditorProvider initialConfig={{schemaDefinition: schema, initialValue}}>
        <Inside />
        {inside}
        <NodePlugin nodes={nodes} />
        <BehaviorPlugin
          behaviors={[...codeBlockBehaviors, ...captionBehaviors, pasteLinkAsEmbed]}
        />
        <PortableTextEditable />
      </EditorProvider>,
    )
  })
  await act(async () => new Promise((resolve) => setTimeout(resolve, 20)))
  const send = (...events: Array<Parameters<Editor['send']>[0]>) =>
    act(async () => events.forEach((event) => editor.send(event)))
  const key = (name: string) =>
    act(async () => {
      host!
        .querySelector('[data-pt-editor]')!
        .dispatchEvent(new KeyboardEvent('keydown', {key: name, bubbles: true, cancelable: true}))
    })
  const paste = (text: string) =>
    act(async () => {
      // jsdom has no clipboard: only what the room's own behaviors read from one.
      const dataTransfer = {
        getData: (type: string) => (type === 'text/plain' ? text : ''),
        files: [],
      }
      editor.send({
        type: 'clipboard.paste',
        originEvent: {dataTransfer},
        position: {selection: editor.getSnapshot().context.selection!},
      } as never)
    })
  const body = () => editor.getSnapshot().context.value as Block[]
  const block = (blockKey: string) => body().find((candidate) => candidate._key === blockKey)!
  /** The caret in the caption of a block. */
  const caret = (blockKey: string, at: 'start' | 'end') => {
    const line = (
      block(blockKey).caption as Array<{
        _key: string
        children: Array<{_key: string; text: string}>
      }>
    )[0]!
    const span = line.children[0]!
    const point = {
      path: [{_key: blockKey}, 'caption', {_key: line._key}, 'children', {_key: span._key}],
      offset: at === 'start' ? 0 : span.text.length,
    }
    return send({type: 'select', at: {anchor: point, focus: point}})
  }
  const focusKey = () =>
    (editor.getSnapshot().context.selection?.focus.path[0] as {_key: string} | undefined)?._key
  const inCaption = () =>
    editor.getSnapshot().context.selection?.focus.path.includes('caption') ?? false
  return {send, key, paste, body, block, caret, focusKey, inCaption}
}

describe('where a caption is written in place', () => {
  it('is in a body that stores it as text blocks, and not in one that stores a string', () => {
    expect(captionTypes(schema)).toEqual(['image', 'embed'])
    expect(captionInPlace(schemaOf('theirBody'), 'image')).toBe(false)
    const kind = (name: string) =>
      (
        bodyNodes(schemaOf(name)).find((node) => (node as {type?: string}).type === 'image') as {
          kind: string
        }
      ).kind
    expect(kind('body')).toBe('container')
    expect(kind('theirBody')).toBe('blockObject')
  })
})

describe('an image’s caption in the room', () => {
  it('is written under the picture, with what the picture already holds left alone', async () => {
    const r = await room([paragraph('p', 'before'), image('i')])
    await r.caret('i', 'start')
    await r.send(
      {type: 'insert.text', text: 'A desk, '},
      {type: 'decorator.toggle', decorator: 'em'},
      {type: 'insert.text', text: 'before'},
    )
    expect(captionToText(r.block('i').caption)).toBe('A desk, before')
    expect(r.block('i')).toMatchObject({alt: 'A desk', asset: {_ref: 'image-abc-1x1-png'}})
    const [line] = r.block('i').caption as Array<{children: Array<{marks: string[]}>}>
    expect(line!.children.map((child) => child.marks)).toEqual([[], ['em']])
    expect(host!.querySelector('[data-caption]')?.textContent).toContain('A desk, before')
  })

  it('is never a heading or a list', async () => {
    const r = await room([image('i', 'A desk')])
    await r.caret('i', 'end')
    await r.send(
      {type: 'style.toggle', style: 'h2'},
      {type: 'list item.toggle', listItem: 'bullet'},
    )
    expect(r.block('i').caption).toMatchObject([{style: 'normal'}])
    expect((r.block('i').caption as Block[])[0]!.listItem).toBeUndefined()
  })

  it('is left with Enter, to carry on writing below', async () => {
    const r = await room([image('i', 'A desk'), paragraph('p', 'after')])
    await r.caret('i', 'end')
    await r.send({type: 'insert.break'}, {type: 'insert.text', text: 'next'})
    expect(r.block('i').caption).toHaveLength(1)
    expect(r.body().map((block) => block._type)).toEqual(['image', 'block', 'block'])
    expect((r.body()[1]!.children as Array<{text: string}>)[0]!.text).toBe('next')
    expect(r.inCaption()).toBe(false)
  })

  it('keeps its picture when Backspace is pressed at its start, written in or not', async () => {
    for (const caption of ['', 'A desk']) {
      const r = await room([paragraph('p', 'before'), image('i', caption)])
      await r.caret('i', 'start')
      await r.send({type: 'delete.backward', unit: 'character'})
      expect(r.body().map((block) => block._type)).toEqual(['block', 'image'])
      expect(captionToText(r.block('i').caption)).toBe(caption)
      act(() => root?.unmount())
    }
  })

  it('still loses a character to Backspace anywhere else', async () => {
    const r = await room([image('i', 'A desk')])
    await r.caret('i', 'end')
    await r.send({type: 'delete.backward', unit: 'character'})
    expect(captionToText(r.block('i').caption)).toBe('A des')
  })

  it('gets a line to arrow down into when the picture ends the piece', async () => {
    const r = await room([paragraph('p', 'before'), image('i', 'A desk')])
    await r.caret('i', 'end')
    await r.key('ArrowDown')
    expect(r.body().map((block) => block._type)).toEqual(['block', 'image', 'block'])
    expect(r.focusKey()).toBe(r.body()[2]!._key)
  })

  it('takes what is pasted as plain text on its one line, a video link included', async () => {
    const r = await room([image('i', '')])
    await r.caret('i', 'start')
    await r.paste('A desk,\nbefore')
    expect(r.block('i').caption).toHaveLength(1)
    expect(captionToText(r.block('i').caption)).toBe('A desk, before')
    await r.paste(' https://youtu.be/dQw4w9WgXcQ')
    expect(r.body().map((block) => block._type)).toEqual(['image'])
  })

  it('is there to write in on an image that has none yet', async () => {
    const r = await room([image('i')])
    expect(captionToText(r.block('i').caption)).toBe('')
    expect(host!.querySelector('[data-caption] [data-empty]')).not.toBeNull()
  })
})

describe('an Embed’s caption in the room', () => {
  it('is written in the card', async () => {
    const r = await room([
      {
        _type: 'embed',
        _key: 'e',
        url: 'https://youtu.be/dQw4w9WgXcQ',
        caption: textToCaption('A song'),
      },
    ])
    await r.caret('e', 'end')
    await r.send({type: 'insert.text', text: ', again'})
    expect(captionToText(r.block('e').caption)).toBe('A song, again')
    expect(r.block('e').url).toBe('https://youtu.be/dQw4w9WgXcQ')
  })
})

describe('captions that are still a string', () => {
  it('are found on the blocks whose caption the room writes in place', () => {
    const body = [
      {_type: 'image', _key: 'a', caption: 'Old'},
      {_type: 'image', _key: 'b', caption: textToCaption('New')},
      {_type: 'image', _key: 'c'},
      {_type: 'embed', _key: 'd', caption: ''},
      {_type: 'callout', _key: 'e', caption: 'Theirs'},
    ]
    expect([...legacyCaptions(body, ['image', 'embed'])]).toEqual([
      ['a', 'Old'],
      ['d', ''],
    ])
    expect(legacyCaptions(undefined, ['image']).size).toBe(0)
  })
})

describe('a caption that is still a string, in a piece the room may change', () => {
  const legacy = (caption: string): Block[] => [
    {...image('i'), caption},
    paragraph('p', 'After'),
  ]
  /** The document goes on holding the string: what the editor writes hasn't reached it yet. */
  async function stale(caption: string) {
    const document = legacy(caption)
    sdk.body = document
    const r = await room(document, <Migrate />)
    return r
  }
  const later = () => act(async () => new Promise((resolve) => setTimeout(resolve, 450)))

  it('is rewritten as text', async () => {
    const r = await stale('Old')
    expect(captionToText(r.block('i').caption)).toBe('Old')
    expect(Array.isArray(r.block('i').caption)).toBe(true)
  })

  it('is rewritten once, so what the Writer writes next is kept', async () => {
    const r = await stale('Old')
    await r.caret('i', 'end')
    await r.send({type: 'insert.text', text: ', and new'})
    await later()
    expect(captionToText(r.block('i').caption)).toBe('Old, and new')
  })

  it('stays cleared when the Writer clears it', async () => {
    const r = await stale('Old')
    await r.send({type: 'block.unset', at: [{_key: 'i'}], props: ['caption']})
    await later()
    expect(captionToText(r.block('i').caption)).toBe('')
  })

  it('that was empty doesn’t take away the caption the Writer adds', async () => {
    const r = await stale('')
    await r.caret('i', 'end')
    await r.send({type: 'insert.text', text: 'Mine'})
    await later()
    expect(captionToText(r.block('i').caption)).toBe('Mine')
  })
})
