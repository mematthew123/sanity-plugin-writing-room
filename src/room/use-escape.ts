import {useEffect} from 'react'

const DIALOG = '[role="dialog"]'
const POPOVER = '[data-ui="Popover"]'

/** What was open when an Esc was pressed, and what became of it by the time the key reached the window. */
export interface EscapeLayers {
  /** A dialog was open, on the way down or now. */
  dialog: boolean
  /** Each popover that was open on the way down, or is open now. */
  popovers: Array<{
    /** Open on the way down, and gone now: something closed it with this key. */
    closed: boolean
    /** The focused element is inside it. */
    holdsFocus: boolean
  }>
  /** The focused element says it has a popup open (`aria-expanded="true"`): a combobox, a menu button. */
  focusHasPopup: boolean
}

/**
 * Whether an Esc belongs to something else. A dialog always takes it. A popover takes it only when
 * the Writer is in it: one that isn't theirs (the Studio announcing something in a corner of the
 * window, and staying there) would otherwise hold the key for as long as it is shown.
 */
export function escapeIsTaken({dialog, popovers, focusHasPopup}: EscapeLayers): boolean {
  if (dialog) return true
  if (popovers.length === 0) return false
  return focusHasPopup || popovers.some((popover) => popover.closed || popover.holdsFocus)
}

/** Ignores an Esc that something else (a dialog, a popover in use, an IME composition) is using. */
export function useEscape(onEscape: () => void) {
  useEffect(() => {
    // An input can close its own popover while handling the key, so by the time the key reaches
    // the window there's nothing left to see. Look on the way down, before anything has handled it.
    let dialogWasOpen = false
    let popoversWereOpen: Element[] = []
    function noteLayers(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      dialogWasOpen = !!document.querySelector(DIALOG)
      popoversWereOpen = [...document.querySelectorAll(POPOVER)]
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return
      const focused = document.activeElement
      const popovers = new Set([...popoversWereOpen, ...document.querySelectorAll(POPOVER)])
      const taken = escapeIsTaken({
        dialog: dialogWasOpen || !!document.querySelector(DIALOG),
        popovers: [...popovers].map((popover) => ({
          closed: !popover.isConnected,
          holdsFocus: popover.contains(focused),
        })),
        focusHasPopup: focused?.getAttribute('aria-expanded') === 'true',
      })
      popoversWereOpen = []
      if (!taken) onEscape()
    }
    window.addEventListener('keydown', noteLayers, true)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', noteLayers, true)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [onEscape])
}
