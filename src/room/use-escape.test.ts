import {describe, expect, it} from 'vitest'
import {escapeIsTaken} from './use-escape'

const idle = {closed: false, holdsFocus: false}

describe('escapeIsTaken', () => {
  it('is the room’s when nothing is open', () => {
    expect(escapeIsTaken({dialog: false, popovers: [], focusHasPopup: false})).toBe(false)
  })

  it('is a dialog’s whenever one is open', () => {
    expect(escapeIsTaken({dialog: true, popovers: [], focusHasPopup: false})).toBe(true)
  })

  it('is the room’s when the only popover is one the Writer isn’t in', () => {
    // The Studio's own announcement, in a corner of the window: Esc doesn't close it.
    expect(escapeIsTaken({dialog: false, popovers: [idle], focusHasPopup: false})).toBe(false)
  })

  it('is a popover’s when the key closed it', () => {
    expect(escapeIsTaken({dialog: false, popovers: [{closed: true, holdsFocus: false}], focusHasPopup: false})).toBe(true)
  })

  it('is a popover’s when focus is inside it', () => {
    expect(escapeIsTaken({dialog: false, popovers: [{closed: false, holdsFocus: true}], focusHasPopup: false})).toBe(true)
  })

  it('is a popover’s when the focused control says its popup is open', () => {
    expect(escapeIsTaken({dialog: false, popovers: [idle], focusHasPopup: true})).toBe(true)
  })

  it('is a popover’s when the Writer is in one and another is only standing by', () => {
    expect(escapeIsTaken({dialog: false, popovers: [idle, {closed: true, holdsFocus: false}], focusHasPopup: false})).toBe(true)
  })

  it('is the room’s when a control says its popup is open but no popover is', () => {
    // The room's own buttons use `aria-expanded` for panels that handle Esc themselves.
    expect(escapeIsTaken({dialog: false, popovers: [], focusHasPopup: true})).toBe(false)
  })
})
