import {describe, expect, it} from 'vitest'
import {captionToText, textToCaption} from './caption'

describe('a caption', () => {
  it('reads as plain text, whichever way it is stored', () => {
    expect(captionToText('A desk')).toBe('A desk')
    expect(captionToText(textToCaption('A desk'))).toBe('A desk')
    expect(captionToText(undefined)).toBe('')
  })

  it('reads as nothing when it is only the empty line the room keeps to write on', () => {
    expect(captionToText(textToCaption(''))).toBe('')
  })

  it('joins its formatted parts and its lines', () => {
    const line = (...texts: string[]) => ({
      _type: 'block',
      children: texts.map((text) => ({_type: 'span', text})),
    })
    expect(captionToText([line('A ', 'quiet', ' desk'), line(''), line('Before')])).toBe(
      'A quiet desk Before',
    )
  })

  it('is one line when made from text, with a key of its own', () => {
    let count = 0
    const caption = textToCaption(' A desk,\nbefore ', () => `k${count++}`)
    expect(caption).toHaveLength(1)
    expect(caption[0]).toMatchObject({
      _type: 'block',
      _key: 'k0',
      style: 'normal',
      children: [{_key: 'k1', text: 'A desk, before'}],
    })
  })
})
