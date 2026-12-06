# sanity-plugin-writing-room

## 0.9.1

### Patch Changes

- [#54](https://github.com/mematthew123/sanity-plugin-writing-room/pull/54) [`e9520d7`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/e9520d7ecf16d6313f58759ef47b8c01c0d37656) Thanks [@mematthew123](https://github.com/mematthew123)! - The room holds still, and holds up, with writing it wasn't designed around.

  - **Long titles and words.** A title longer than its row in the Lobby is cut short with an ellipsis, where it used to widen the whole page; a word longer than the Continue card breaks inside it. A title of nothing but spaces reads "Untitled".
  - **Messages on a phone.** The Sorting offer wraps where it used to run off both sides of the window, and a problem keeps its Dismiss beside it.
  - **The bar.** The status shortens before anything is pushed out of the bar, and Publish and Unlock keep their width while their label changes.
  - **Nothing moves as it loads.** The Lobby's rows wait for the card above them; the Prose keeps its line breaks when Newsreader arrives, held by a Georgia stand-in of the same measure; an image in the body holds its place before it loads; a validation message in Details no longer pushes the fields under it.
  - **Touch.** Hover styles are for pointers that hover, with a press state for everything else; no tap highlight; the bar, the foot and the column keep clear of the notch and the home indicator; links ask for the URL keyboard.
  - The Insert Menu opened with `/` appears at once, and the word count's digits no longer shift as they change.

  `scripts/worst-case.mjs` seeds the drafts these were found with (`seed`, then `clear`).

## 0.9.0

### Minor Changes

- [#52](https://github.com/mematthew123/sanity-plugin-writing-room/pull/52) [`0668d31`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/0668d3158c3efdebdb71b614a7e74647e2572863) Thanks [@mematthew123](https://github.com/mematthew123)! - **Breaking:** the caption of an image or an Embed is now stored as text blocks (plain lines that take bold, italic and links) where it used to be one string. In the room a caption is written in place, under the picture or in the Embed's card, as part of the piece: the caret arrows into it from the line below, undo treats it like any other line, and it can hold bold, italic and links. Enter in a caption carries on in a new line below the block, pasted text arrives as plain text, and Backspace at the start of a caption leaves the image where it is.

  The room rewrites a caption that is still a string as text blocks the first time it opens the document for writing. It also keeps one empty line in every caption to write on, so an image or Embed with no caption gets an empty one when its document is first opened for writing. Your site needs to render `caption` as Portable Text and leave it out when it has no words, and should keep reading a string until every document has been opened or you have run the migration in [Captions](https://writingroom.studio/docs/) in the guide. This applies to the plugin's own `body` and Embed types: an image type of your own with a string `caption` keeps its input.

## 0.8.0

### Minor Changes

- [#47](https://github.com/mematthew123/sanity-plugin-writing-room/pull/47) [`acafb19`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/acafb1996fd421edd987ab9a3e58a0763f9302d8) Thanks [@mematthew123](https://github.com/mematthew123)! - **Breaking:** a Code Block now stores its code as `lines` (one plain text block for each line) where it used to hold one `code` string. In the room the code is written in place, as part of the piece: the caret moves into and out of it with the arrow keys, a selection can run from a paragraph into code, and undo treats it like any other line. Enter starts a new line as far in as the one before it, Tab indents by two spaces and Shift+Tab takes them off again, and pasted text keeps its lines and indentation. To leave, press Enter a third time after two blank lines at the end, or Cmd/Ctrl+Enter from anywhere; Backspace in an empty Code Block removes it. Bold, links, headings and lists can't be applied to code.

  The room rewrites a Code Block that still has `code` as `lines` the first time it opens the document for writing. Your site needs to render `lines` (join each line's text with a newline), and should keep reading `code` until every document has been opened or you have run the migration in [Code Blocks](https://writingroom.studio/docs/) in the guide. In the document form the code is still a plain text area.

## 0.7.0

### Minor Changes

- [#21](https://github.com/mematthew123/sanity-plugin-writing-room/pull/21) [`6300e0c`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/6300e0cd901f1859cf00c4bda527953f27c938c2) Thanks [@mematthew123](https://github.com/mematthew123)! - The room's styles are now plain CSS that the plugin carries inside its own JavaScript, and `styled-components` is no longer a peer dependency. Nothing changes in how the room looks or how it's installed: there is still no stylesheet to import. Sanity is moving the Studio off styled-components, and the room no longer depends on it being there. The styles reach the page when the room is opened, not when the plugin is imported, and carry the page's Content Security Policy nonce where it states one (`<meta property="csp-nonce">` or `__webpack_nonce__`).

### Patch Changes

- [#45](https://github.com/mematthew123/sanity-plugin-writing-room/pull/45) [`da80eef`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/da80eefcc2ccb311a64914dbb9ec661a4e764834) Thanks [@mematthew123](https://github.com/mematthew123)! - Esc works in the room while the Studio is showing a popover of its own, such as an announcement. The room used to leave Esc alone whenever any popover was open, so one the Writer wasn't in held the key for as long as it was shown. Now a popover takes Esc only when the Writer is in it: focus is inside it, the focused control has it open, or the key closed it. A dialog still always takes it.

- [#46](https://github.com/mematthew123/sanity-plugin-writing-room/pull/46) [`97ad930`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/97ad9302a4b47fd5acc4dcfbaa837436c30ac363) Thanks [@mematthew123](https://github.com/mematthew123)! - More of the room's buttons answer a press. Publish, the buttons in the Selection Bubble and the Link Popover, the text-size choices, the + that opens the Insert Menu, and the language and preview toggles on code and embed blocks now shrink slightly while held, as the room's other buttons already did. The room's message also leaves the way it came, fading over 150ms, where it used to vanish at once. Under `prefers-reduced-motion` nothing moves.

- [#42](https://github.com/mematthew123/sanity-plugin-writing-room/pull/42) [`01415ec`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/01415ec2a539dcf704b465a0b79a567b37ef48f5) Thanks [@mematthew123](https://github.com/mematthew123)! - The README is shorter: the pages on document types, schema, scheduling, Sorting, Preview, troubleshooting and compatibility now come with the package in `guide/`, and are at [writingroom.studio/docs](https://writingroom.studio/docs/) as before. Nothing about the plugin itself changes.

## 0.6.0

### Minor Changes

- [#35](https://github.com/mematthew123/sanity-plugin-writing-room/pull/35) [`df1a181`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/df1a181ca34deb277f7c94b6328c3dee5496c9ba) Thanks [@mematthew123](https://github.com/mematthew123)! - Sorting (experimental, off unless set up): paste a whole piece written elsewhere into an empty document and the room offers to sort it into the title and Details. It moves the Writer's own words into fields and picks among the answers a field already offers; it never writes. The judging is done by TypeSafe's Jev through Vercel AI Gateway, from a route you host with `createSortingHandler` from the new `sanity-plugin-writing-room/sorting` entry, turned on with `writingRoom({sorting: {endpoint}})`. See "Sorting a pasted piece" in the README.

### Patch Changes

- [#32](https://github.com/mematthew123/sanity-plugin-writing-room/pull/32) [`7a3d140`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/7a3d1401a2df624189d3a6c09dbf7414a95113ff) Thanks [@mematthew123](https://github.com/mematthew123)! - An array with items in it (a list of references, say) no longer breaks the Details view, and a reference there shows the document it points to.

- [#34](https://github.com/mematthew123/sanity-plugin-writing-room/pull/34) [`58c8d68`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/58c8d6829b9244c98769a1cbf6ea61814a0d344c) Thanks [@mematthew123](https://github.com/mematthew123)! - Paragraphs pasted into the title of a document with an empty body now go to the body: a title can't hold them.

## 0.5.0

### Minor Changes

- [#24](https://github.com/mematthew123/sanity-plugin-writing-room/pull/24) [`fefa67f`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/fefa67fcbae04a095d666b9d6e1d2c6c004d0b64) Thanks [@mematthew123](https://github.com/mematthew123)! - Schedule from the room. Where the Studio has Sanity's scheduled drafts, the panel that asks before publishing also offers **Schedule for later**: pick a time and the document goes live by itself, and a document with no published date gets that time as its date (a date the Writer set is left alone). A scheduled document is locked in the room and shows exactly what will go live; **Unlock** takes it off the schedule so the words or the time can be changed. Nothing to configure, and nothing changes in a Studio without scheduled drafts.

- [#15](https://github.com/mematthew123/sanity-plugin-writing-room/pull/15) [`0dd4fb5`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/0dd4fb5608d710d67eda854c6a14970d2b9bb125) Thanks [@mematthew123](https://github.com/mematthew123)! - Typewriter scrolling and focus dimming are now on by default. Writers who already chose either way keep their choice; both can still be turned off in the `Aa` menu.

## 0.4.0

### Minor Changes

- [#16](https://github.com/mematthew123/sanity-plugin-writing-room/pull/16) [`be9e0b2`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/be9e0b20ae91b6b2ac1c927a544ef67d395f7a94) Thanks [@mematthew123](https://github.com/mematthew123)! - Choose an image that already exists. The Insert Menu now has two image rows, "Upload an image" and "Choose an image". The second offers the image sources your Studio has set up (its own uploads, Media Library, any a plugin adds) and opens the one you pick in its own dialog. The room follows your Studio's `form.image` settings and the body image type's `options.sources`, and no longer uploads a pasted or dropped image in a Studio that has turned uploads off.

### Patch Changes

- [#16](https://github.com/mematthew123/sanity-plugin-writing-room/pull/16) [`be9e0b2`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/be9e0b20ae91b6b2ac1c927a544ef67d395f7a94) Thanks [@mematthew123](https://github.com/mematthew123)! - Numbered lists in the room count 1, 2, 3 again. They were showing 1, 1, 2.

## 0.3.0

### Minor Changes

- [#7](https://github.com/mematthew123/sanity-plugin-writing-room/pull/7) [`e3371fb`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/e3371fbba6ff7d7e9fe0f248fbc6a61c5ec79fd4) Thanks [@mematthew123](https://github.com/mematthew123)! - Details are now edited inside the room.

  - **Details** swaps the body for the document's other fields instead of leaving for the Structure form: every field that isn't the title or the body, on one page in schema order. The title stays put, and the arrow or Esc goes back to the writing.
  - Simple fields (strings, text, numbers, booleans, dates, slugs, tag lists) get the room's own inputs. References, images, arrays of objects, lists of choices and your own custom inputs use Sanity's form, as they look in the rest of your Studio.
  - A publish blocked by a Details field opens Details at that field, and so does the "Add a cover image" nudge.
  - Save state and Publish wait for Details to be saved as well as the writing.
  - A type with only a title and a body has no Details button.
  - A block the room doesn't know now reads **Edit in Structure** (it was "Edit in Details"); it still opens that block in the standard form.
  - If the Details view can't be shown, the room says so and offers **Open in Structure**.

### Patch Changes

- [#7](https://github.com/mematthew123/sanity-plugin-writing-room/pull/7) [`d459d13`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/d459d13850b6e789898e9260dae8d0fec4ba2cbf) Thanks [@mematthew123](https://github.com/mematthew123)! - Details and publishing are sturdier. Publish waits for a validation of the draft as it is saved, and stops if the slug or date changed while you were deciding. Leaving no longer discards a draft that has only Details filled in, and a slug typed in Details isn't replaced by the next title edit. In Details: tags, numbers, dates and web addresses behave better, a publish problem inside an object goes to the field itself, and Escape in a popover closes the popover rather than Details.

- [#7](https://github.com/mematthew123/sanity-plugin-writing-room/pull/7) [`0d1fbda`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/0d1fbda3f5a4b4c6b60caed3d78a94e827afef65) Thanks [@mematthew123](https://github.com/mematthew123)! - Publish now waits for validation to finish. A publish started in the first moment after opening a document, before validation had run, could go through with a required field still empty.

## 0.2.0

### Minor Changes

- [#4](https://github.com/mematthew123/sanity-plugin-writing-room/pull/4) [`a7b4eae`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/a7b4eae79476539b40a07cb7a3670779d2413061) Thanks [@mematthew123](https://github.com/mematthew123)! - A calmer control bar, and a room that works on narrow screens.

  - The Room Controls are now Leave on one side and status, `Aa`, Details, Preview and Publish on the other. Dark mode and fullscreen moved into the `Aa` menu (⌘/Ctrl + Shift + F still works), and its toggles are proper switches.
  - The word count moved to the foot of the page. Problems, the offline message and notices such as "Published" appear there too, in one place, instead of crowding the controls.
  - The controls have paper behind them, so the text no longer scrolls through them.
  - On a phone or a narrow window the bar keeps Leave, `Aa` and Publish; Details, Preview and the word count are in the `Aa` menu. The Insert Menu's `+` moves to the end of the line when there's no margin for it, and the selection bubble stays inside the window.

- [#4](https://github.com/mematthew123/sanity-plugin-writing-room/pull/4) [`a716c79`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/a716c79ed5bb2ca0508bf5edb39bc3c444b9c684) Thanks [@mematthew123](https://github.com/mematthew123)! - The Lobby is now a doorway rather than a document browser.

  - **Continue writing**: the document you last had open in the room (remembered per browser, per project and dataset; otherwise the most recently edited one), shown large with its first lines, word count and when it was last edited.
  - **New**: one modest button ("New Post"); with several types it asks which. It shows when it's working and says so if a document couldn't be started.
  - **Recent**: five more, with a dot on anything readers haven't seen yet, and **Discard** on a start that was never written in.
  - One **Browse everything in Structure** link replaces the per-type "All …" links.
  - The Studio's navbar now stays in the Lobby and steps aside only while a document is open, so the Lobby no longer needs its own Leave button or theme toggle.
  - **Leave** takes you back where you came from: to the document's form if you opened it with "Open in Writing Room", otherwise to the Lobby.

- [#4](https://github.com/mematthew123/sanity-plugin-writing-room/pull/4) [`b02b423`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/b02b423e0625015971013c607ab772660d4b8bad) Thanks [@mematthew123](https://github.com/mematthew123)! - **Breaking:** the `colors` option is replaced by `accent`, the one colour a Studio can change.

  ```diff
  - writingRoom({colors: {light: {accent: '#2F6FA8'}, dark: {accent: '#8DB8E0'}}})
  + writingRoom({accent: '#2F6FA8'})
  + // or one per scheme: accent: {light: '#2F6FA8', dark: '#8DB8E0'}
  ```

  Give one hex colour and the room uses it in light and dark, adjusting it where it must to stay readable on the room's paper (WCAG AA), and works out the selection highlight and the text on Publish from it. The room's paper, neutrals and caution colour are no longer configurable. `createWritingRoomTheme({colors})` becomes `createWritingRoomTheme({accent})`, and the `WritingRoomColors` type is replaced by `WritingRoomAccent`.

- [#4](https://github.com/mematthew123/sanity-plugin-writing-room/pull/4) [`b02b423`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/b02b423e0625015971013c607ab772660d4b8bad) Thanks [@mematthew123](https://github.com/mematthew123)! - Publishing from the room is now a moment, not a click.

  - Publish checks the document as before, then shows where it will go live (your site's address when `preview` is set, otherwise the slug) and asks once: **Publish now** or **Not yet**. Enter confirms, Esc backs out.
  - Afterwards the room says "Published" with a link to **View it live** (when `preview` is set), alongside the cover-image nudge, and keeps it on screen long enough to reach.
  - The title now re-fits itself when the window narrows or the room's fonts load, so a long title is never cut off.

## 0.1.0

### Minor Changes

- [`2590bb1`](https://github.com/mematthew123/sanity-plugin-writing-room/commit/2590bb1fc4fc5e05d373d33fe1c984150e2594cb) Thanks [@mematthew123](https://github.com/mematthew123)! - The plugin now lives in its own repository, [mematthew123/sanity-plugin-writing-room](https://github.com/mematthew123/sanity-plugin-writing-room), and is published from there with npm provenance. Nothing about the plugin's API or behaviour changes.

## 0.0.2

### Patch Changes

- The README's links to the changelog, roadmap and licence now work on npm.

## 0.0.1

The first release, to hold the name on npm. The API may change before 1.0.

- The Writing Room: a full-screen Studio Tool for long-form writing, with a Lobby, controls that recede, formatting on selection, an insert menu, markdown shortcuts, room settings, live sync and presence, publishing and preview from the room.
- `writingRoom({types})` writes any document type. The room finds each type's title, portable text body, slug, published date and cover image in its schema, and only offers what that body can store.
- Embeds, code blocks and section breaks as `writingRoomEmbed`, `writingRoomCodeBlock` and `writingRoomSectionBreak`, registered by the plugin; opt in with `...writingRoomBlocks`.
- Fonts (Newsreader, Figtree) ship with the plugin; the room's colours stay inside it and can be changed with `colors`.
- An optional matching Studio theme from `sanity-plugin-writing-room/theme`.
- `writingRoomSchemaTypes`: a starter `post` and `body` for Studios without one.
