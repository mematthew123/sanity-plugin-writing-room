// @vitest-environment jsdom
import {type Editor, EditorProvider, PortableTextEditable, useEditor} from '@portabletext/editor'
import {BehaviorPlugin, NodePlugin} from '@portabletext/editor/plugins'
import {sanitySchemaToPortableTextSchema} from '@portabletext/sanity-bridge'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import {type ArraySchemaType, createSchema} from 'sanity'
import {afterEach, describe, expect, it} from 'vitest'
import {codeToLines, linesToCode} from '../../code-lines'
import {schemaTypes} from '../../schema'
import {roomBlockTypes} from '../../schema/room-blocks'
import {codeBlockBehaviors, newCodeBlockEvents, useLegacyCodeBlocks} from './code-block'
import {bodyNodes} from './nodes'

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
    ...roomBlockTypes,
    {name: 'bothBody', type: 'array', of: [{type: 'block'}, {type: 'codeBlock'}, {type: 'writingRoomCodeBlock'}]},
  ],
})
const schema = sanitySchemaToPortableTextSchema(compiled.get('bothBody') as ArraySchemaType<unknown>)
const nodes = bodyNodes(schema)

type Block = {_type: string; _key: string; [field: string]: unknown}

const paragraph = (key: string, text: string): Block => ({
  _type: 'block',
  _key: key,
  style: 'normal',
  markDefs: [],
  children: [{_type: 'span', _key: `${key}-span`, text, marks: []}],
})

let root: Root | undefined
let host: HTMLElement | undefined
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
})

async function room(initialValue: Block[], {readOnly = false} = {}) {
  let editor!: Editor
  function Inside() {
    editor = useEditor()
    useLegacyCodeBlocks(readOnly)
    return null
  }
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await act(async () => {
    root!.render(
      <EditorProvider initialConfig={{schemaDefinition: schema, initialValue, readOnly}}>
        <Inside />
        <NodePlugin nodes={nodes} />
        <BehaviorPlugin behaviors={codeBlockBehaviors} />
        <PortableTextEditable />
      </EditorProvider>,
    )
  })
  await act(async () => new Promise((resolve) => setTimeout(resolve, 20)))
  const send = (...events: Array<Parameters<Editor['send']>[0]>) => act(async () => events.forEach((event) => editor.send(event)))
  const key = (name: string, init: KeyboardEventInit = {}) =>
    act(async () => {
      host!.querySelector('[data-pt-editor]')!.dispatchEvent(
        new KeyboardEvent('keydown', {key: name, bubbles: true, cancelable: true, ...init}),
      )
    })
  const body = () => editor.getSnapshot().context.value as Block[]
  const shape = () => body().map((block) => (block._type === 'block' ? 'paragraph' : linesToCode(block.lines)))
  const focusKey = () => {
    const path = editor.getSnapshot().context.selection?.focus.path ?? []
    return (path[0] as {_key: string} | undefined)?._key
  }
  const caret = (blockKey: string, at: 'start' | 'end', line = at === 'start' ? 0 : -1) => {
    const block = body().find((candidate) => candidate._key === blockKey)!
    const target = (Array.isArray(block.lines) ? block.lines.at(line) : block) as {
      _key: string
      children: Array<{_key: string; text: string}>
    }
    const span = target.children[0]!
    const point = {
      path: Array.isArray(block.lines)
        ? [{_key: blockKey}, 'lines', {_key: target._key}, 'children', {_key: span._key}]
        : [{_key: blockKey}, 'children', {_key: span._key}],
      offset: at === 'start' ? 0 : span.text.length,
    }
    return send({type: 'select', at: {anchor: point, focus: point}})
  }
  return {send, key, body, shape, focusKey, caret, editor: () => editor}
}

const code = (key: string, text: string, type = 'codeBlock'): Block => ({
  _type: type,
  _key: key,
  language: 'text',
  lines: codeToLines(text),
})

describe('a Code Block in the room', () => {
  it('is written in place, a line for each Enter, and takes no formatting', async () => {
    const r = await room([paragraph('p', '')])
    await r.caret('p', 'start')
    await r.send(...newCodeBlockEvents('codeBlock'))
    await r.send({type: 'insert.text', text: 'const a = 1'}, {type: 'insert.break'}, {type: 'insert.text', text: 'a'})
    await r.send({type: 'decorator.toggle', decorator: 'strong'}, {type: 'insert.text', text: '++'})
    await r.send({type: 'style.toggle', style: 'h2'}, {type: 'list item.toggle', listItem: 'bullet'})
    expect(r.shape()).toEqual(['const a = 1\na++'])
    const lines = r.body()[0]!.lines as Array<{style: string; listItem?: string; children: Array<{marks: string[]}>}>
    expect(lines.every((line) => line.style === 'normal' && !line.listItem)).toBe(true)
    expect(lines.flatMap((line) => line.children.flatMap((child) => child.marks))).toEqual([])
  })

  it('works under the prefixed name too', async () => {
    const r = await room([code('c', 'a', 'writingRoomCodeBlock')])
    await r.caret('c', 'end')
    await r.send({type: 'insert.break'}, {type: 'insert.text', text: 'b'})
    expect(r.shape()).toEqual(['a\nb'])
  })

  it('keeps a blank line, and leaves on the third Enter after two', async () => {
    const r = await room([code('c', 'a')])
    await r.caret('c', 'end')
    await r.send({type: 'insert.break'}, {type: 'insert.break'})
    expect(r.shape()).toEqual(['a\n\n'])
    await r.send({type: 'insert.break'})
    expect(r.shape()).toEqual(['a', 'paragraph'])
    expect(r.focusKey()).toBe(r.body()[1]!._key)
    await r.send({type: 'insert.text', text: 'on we go'})
    expect(r.body()[1]).toMatchObject({_type: 'block', style: 'normal', children: [{text: 'on we go'}]})
  })

  it('keeps blank lines in the middle of code', async () => {
    const r = await room([code('c', 'a\n\n\nb')])
    await r.caret('c', 'start', 2)
    await r.send({type: 'insert.break'})
    expect(r.shape()).toEqual(['a\n\n\n\nb'])
  })

  it('leaves on Cmd+Enter from any line', async () => {
    const r = await room([code('c', 'a\nb'), paragraph('p', 'after')])
    await r.caret('c', 'start', 0)
    await r.key('Enter', {metaKey: true})
    expect(r.shape()).toEqual(['a\nb', 'paragraph', 'paragraph'])
    expect(r.focusKey()).toBe(r.body()[1]!._key)
  })

  it('makes a line to arrow into when it is the first or last thing in the piece', async () => {
    const r = await room([code('c', 'a\nb')])
    await r.caret('c', 'end')
    await r.key('ArrowDown')
    expect(r.shape()).toEqual(['a\nb', 'paragraph'])
    await r.caret('c', 'start')
    await r.key('ArrowUp')
    expect(r.shape()).toEqual(['paragraph', 'a\nb', 'paragraph'])
    // Now there are lines either side, the arrows are the browser's again.
    await r.caret('c', 'end')
    await r.key('ArrowDown')
    await r.caret('c', 'start')
    await r.key('ArrowUp')
    expect(r.shape()).toHaveLength(3)
  })

  it('indents on Tab', async () => {
    const r = await room([code('c', 'a')])
    await r.caret('c', 'start')
    await r.key('Tab')
    expect(r.shape()).toEqual(['  a'])
  })

  it('takes a step of indentation off on Shift+Tab, and leaves the caret where it was in the text', async () => {
    const r = await room([code('c', 'a\n    b\n c\n\td')])
    await r.caret('c', 'end', 1)
    await r.key('Tab', {shiftKey: true})
    await r.send({type: 'insert.text', text: '!'})
    expect(r.shape()).toEqual(['a\n  b!\n c\n\td'])
    await r.caret('c', 'end', 2)
    await r.key('Tab', {shiftKey: true})
    await r.caret('c', 'end', 3)
    await r.key('Tab', {shiftKey: true})
    await r.caret('c', 'end', 0)
    await r.key('Tab', {shiftKey: true})
    expect(r.shape()).toEqual(['a\n  b!\nc\nd'])
  })

  it('starts a new line as far in as the one before it', async () => {
    const r = await room([code('c', '  if (a) {')])
    await r.caret('c', 'end')
    await r.send({type: 'insert.break'}, {type: 'insert.text', text: 'b()'})
    expect(r.shape()).toEqual(['  if (a) {\n  b()'])
  })

  it('carries down only the indentation before the caret', async () => {
    const r = await room([code('c', '    a')])
    await r.caret('c', 'start')
    await r.send({type: 'insert.break'})
    expect(r.shape()).toEqual(['\n    a'])
  })

  it('still leaves on the third Enter from indented code', async () => {
    const r = await room([code('c', '  a')])
    await r.caret('c', 'end')
    await r.send({type: 'insert.break'}, {type: 'insert.break'}, {type: 'insert.break'})
    expect(r.shape()).toEqual(['  a', 'paragraph'])
  })

  it('takes pasted lines as they are, joining the first to the line the caret is on', async () => {
    const r = await room([code('c', 'a')])
    await r.caret('c', 'end')
    // What a paste of "b\n  c" raises; jsdom has no clipboard to paste from.
    await r.send({type: 'insert.blocks', blocks: codeToLines('b\n  c'), placement: 'auto', select: 'end'})
    await r.send({type: 'insert.text', text: '!'})
    expect(r.shape()).toEqual(['ab\n  c!'])
  })

  it('goes on Backspace when there is nothing in it', async () => {
    const r = await room([paragraph('p', 'before'), code('c', '')])
    await r.caret('c', 'start')
    await r.send({type: 'delete.backward', unit: 'character'})
    expect(r.shape()).toEqual(['paragraph', 'paragraph'])
    expect(r.focusKey()).toBe(r.body()[1]!._key)
  })

  it('rewrites a Code Block that still holds one `code` string as lines', async () => {
    const r = await room([{_type: 'codeBlock', _key: 'old', language: 'css', code: 'a {\n  b: c;\n}'}])
    await act(async () => new Promise((resolve) => setTimeout(resolve, 300)))
    expect(r.body()[0]).not.toHaveProperty('code')
    expect(r.body()[0]).toMatchObject({language: 'css'})
    expect(r.shape()).toEqual(['a {\n  b: c;\n}'])
  })

  it('leaves the old `code` where it is in a piece it may not change', async () => {
    const r = await room([{_type: 'codeBlock', _key: 'old', language: 'css', code: 'a {}'}], {readOnly: true})
    expect(r.body()[0]).toMatchObject({code: 'a {}'})
    expect(host!.textContent).toContain('a {}')
  })
})
