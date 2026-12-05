---
'sanity-plugin-writing-room': patch
---

The room holds still, and holds up, with writing it wasn't designed around.

- **Long titles and words.** A title longer than its row in the Lobby is cut short with an ellipsis, where it used to widen the whole page; a word longer than the Continue card breaks inside it. A title of nothing but spaces reads "Untitled".
- **Messages on a phone.** The Sorting offer wraps where it used to run off both sides of the window, and a problem keeps its Dismiss beside it.
- **The bar.** The status shortens before anything is pushed out of the bar, and Publish and Unlock keep their width while their label changes.
- **Nothing moves as it loads.** The Lobby's rows wait for the card above them; the Prose keeps its line breaks when Newsreader arrives, held by a Georgia stand-in of the same measure; an image in the body holds its place before it loads; a validation message in Details no longer pushes the fields under it.
- **Touch.** Hover styles are for pointers that hover, with a press state for everything else; no tap highlight; the bar, the foot and the column keep clear of the notch and the home indicator; links ask for the URL keyboard.
- The Insert Menu opened with `/` appears at once, and the word count's digits no longer shift as they change.

`scripts/worst-case.mjs` seeds the drafts these were found with (`seed`, then `clear`).
