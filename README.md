# sanity-plugin-writing-room

A calm, full-screen place to write long-form content inside Sanity Studio: Posts, articles, case studies, whatever your Studio writes.

[![The Writing Room in dark mode: an essay's title and body, and little else.](https://raw.githubusercontent.com/mematthew123/sanity-plugin-writing-room/main/docs/images/room-dark.png)](https://writingroom.studio)

**[writingroom.studio](https://writingroom.studio)** has the docs, more pictures and a short film of the room in use.

Most Studios put writing in a form: panes, field labels and a toolbar around every sentence. The Writing Room is a Studio Tool with its own route that shows only a document's title and body, and gets out of the way while you type. Everything else (slug, excerpt, cover image, tags, any field of your own) is under **Details**: one click swaps the body for those fields, without leaving the room. It works with the document types you already have.

- **The Lobby**: a doorway, not a document browser. Continue the piece you were last in, start something new, or pick from a few recent ones. The Studio's navbar stays above it, and Structure is one link away for everything else.
- **Controls that recede**: Leave on one side; status, Details, Preview and Publish on the other. They fade after a few keystrokes and return when you pause. The word count sits at the foot of the page, and anything the room needs to tell you appears there too.
- **Formatting on selection**: bold, italic, headings, quotes and links in a small bubble above selected text.
- **An insert menu**: click the `+` beside an empty line, or type `/`, for images (uploaded, or chosen from the image sources your Studio already has), embeds (YouTube, Vimeo, Spotify), code blocks, section breaks, quotes and lists.
- **Markdown as you type**: `##`, `>`, `-`, `1.`, `---` and code fences.
- **Room settings**: one `Aa` menu for text size, typewriter scrolling and focus dimming (kept per Writer in the browser, no setup), dark mode and fullscreen.
- **Any screen**: on a phone or a narrow window the controls keep to Leave, `Aa` and Publish, and the rest moves into the `Aa` menu.
- **Live sync and presence** through the Sanity App SDK. The room says when you're offline and keeps your words until you're back.
- **Publish from the room**: the slug is settled and the date stamped for you. If something blocks the publish, the room takes you straight to it; if nothing does, it shows where the document will go live and asks once. Afterwards, a link to the live page (when `preview` says where your site is).
- **Or schedule it**: where your Studio has [scheduled drafts](https://www.sanity.io/docs/studio/scheduled-drafts), the same panel offers a time instead. A scheduled document is locked and shows exactly what will go live; unlock it to change the words or the time. See [Scheduling](https://writingroom.studio/docs/scheduling/).
- **Preview** opens the document on your site in draft mode, exactly as readers will see it.

> **Status: 0.x.** The API may change before 1.0; breaking changes are listed in the [changelog](https://github.com/mematthew123/sanity-plugin-writing-room/blob/main/CHANGELOG.md). What's next is in the [roadmap](https://github.com/mematthew123/sanity-plugin-writing-room/blob/main/ROADMAP.md).

## Requirements

The plugin runs inside Sanity Studio. It doesn't care what your website is built with.

| You need | Version | Why |
|---|---|---|
| Sanity Studio | `sanity` 6.22 or newer (v6) | The version the room is written and tested against. Older 6.x releases are being checked (see [Compatibility](https://writingroom.studio/docs/compatibility/)). |
| React | 19.3.1 or newer | Required by `@portabletext/editor` 8. |
| `styled-components` | 6.1.18 or newer | The room's styling, as in the Studio itself. |
| Node.js | 22.12 or newer | Required by Sanity Studio v6 to run `sanity dev` and `sanity build`. |
| Studio auto-updates | **Off** | See [Why auto-updates off?](#install). |

**Do I need Next.js?** No. The room only needs a Studio. Next.js matters only if you turn on **Preview**, and even then any site can do it (see [Preview on your site](https://writingroom.studio/docs/preview-on-your-site/)).

## Install

Three steps, from your Studio's folder.

**1. Add the package.**

```sh
npm install sanity-plugin-writing-room
```

**2. Add the plugin, with the document types you write in.**

```ts
// sanity.config.ts
import {writingRoom} from 'sanity-plugin-writing-room'

export default defineConfig({
  // …
  plugins: [structureTool(), writingRoom({types: ['post']})],
})
```

**3. Turn off Studio auto-updates.**

```ts
// sanity.cli.ts
export default defineCliConfig({
  // …
  deployment: {autoUpdates: false},
})
```

That's all. Run `sanity dev`: **Writing Room** appears in the Studio's navigation, and each of those documents gets an **Open in Writing Room** action.

**Which types?** Your own `post`, `article`, `caseStudy`… The room finds each one's title, body, slug and published date by itself (see [Document types](https://writingroom.studio/docs/document-types/)) and only offers what its body can store. No Post type yet? Register the starter one: `schema: {types: writingRoomSchemaTypes}` (see [Schema](https://writingroom.studio/docs/schema/)).

**Starting from scratch?** [Calm Editor](https://github.com/mematthew123/calm-editor) is a template with a Studio, the Writing Room and a Reading Site in the same typography and colour: both ends of a blog at once.

**Why auto-updates off?** The room uses Sanity's App SDK (`@sanity/sdk-react`). An auto-updating Studio loads `sanity` from a CDN but bundles its own copy of the SDK, so the two never share a React context and the room can't start. This only shows up in a **deployed** Studio, not in `sanity dev`. To upgrade later, bump `sanity` and deploy again.

## Look and feel

The room brings its own look, and none of it reaches the rest of your Studio:

- **Fonts.** Newsreader (prose, with a true italic) and Figtree (controls) come with the plugin, Latin and Latin Extended, and load the first time the room opens. Nothing to install. Other scripts fall back to Georgia and the system UI font.
- **Colours.** The room's paper, warm neutrals and clay accent apply inside the room only. The accent (links, the caret, focus rings, Publish) is the one colour you can change, to match your brand:

  ```ts
  writingRoom({
    types: ['post'],
    accent: '#2F6FA8',
  })
  ```

  Give one hex colour and the room uses it in light and dark, adjusting it where it has to so it stays readable on the room's paper (WCAG AA), and works out the selection highlight and the text on Publish from it. To choose each yourself: `accent: {light: '#2F6FA8', dark: '#8DB8E0'}`.

### A matching Studio theme (optional)

To give the rest of the Studio the room's colours and Figtree, so moving in and out of the room isn't a jolt, use the theme. It needs `@sanity/themer`:

```sh
npm install @sanity/themer
```

```ts
import {writingRoomTheme} from 'sanity-plugin-writing-room/theme'

export default defineConfig({
  // …
  theme: writingRoomTheme,
})
```

If you changed the room's accent, build the theme from the same one: `theme: createWritingRoomTheme({accent: '#2F6FA8'})`.

## What the plugin adds

- the **Writing Room** Tool at `/writing-room`, with a Lobby to continue or start from;
- an **Open in Writing Room** action on the room's document types (Posts, by default). Leave then takes you back to that document's form; from the Lobby, back to the Lobby;
- a wrapper around the built-in **Publish** on those types, so a document published from the form gets the same settled slug and published date as one published from the room.

## Documentation

The rest of the docs are at [writingroom.studio/docs](https://writingroom.studio/docs/). The same pages come with the package and are in this repository, in [`guide/`](https://github.com/mematthew123/sanity-plugin-writing-room/tree/main/guide).

- [Document types](https://writingroom.studio/docs/document-types/): writing in types of your own, and how the room finds each one's title, body, slug and date.
- [Schema](https://writingroom.studio/docs/schema/): a starter `post` and `body`, for a Studio with nothing to write in yet.
- [Scheduling](https://writingroom.studio/docs/scheduling/): publishing at a time you choose, with Sanity's Scheduled Drafts.
- [Sorting a pasted piece](https://writingroom.studio/docs/sorting-a-pasted-piece-experimental/) (experimental): a whole piece pasted from elsewhere, sorted into the title and Details.
- [Preview on your site](https://writingroom.studio/docs/preview-on-your-site/): the document on your site in draft mode.
- [Troubleshooting](https://writingroom.studio/docs/troubleshooting/): when the room can't start, and other things that go wrong.
- [Compatibility](https://writingroom.studio/docs/compatibility/): the versions of Sanity the room is tested with.

To work on the plugin itself, see [CONTRIBUTING.md](https://github.com/mematthew123/sanity-plugin-writing-room/blob/main/CONTRIBUTING.md).

## License

[MIT](https://github.com/mematthew123/sanity-plugin-writing-room/blob/main/LICENSE)
