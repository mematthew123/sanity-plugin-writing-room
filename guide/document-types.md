# Document types

The room writes Posts by default. To write other kinds too, list their document types:

```ts
writingRoom({
  types: ['post', 'caseStudy'],
})
```

## Fields

The room reads each type's schema to find what it writes:

| | It looks for | If there's none |
|---|---|---|
| Title | `title`, else the field the type's preview shows as its title, else the first string field | The type is left out |
| Body | `body`, else `content`, else the first portable text field | The type is left out |
| Slug | `slug`, else the first slug field | No slug is settled on publish |
| Published date | `publishedAt`, else the first date field whose name contains "publish" | No date is stamped on publish |
| Cover image | `coverImage`, else `mainImage`, else the first image field | No "Add a cover image" nudge after a publish |

If it guesses wrong, name the field: `{type: 'article', fields: {body: 'content', title: 'headline'}}`. Every other field (excerpt, tags, a client name…) shows up under **Details**, with nothing to configure.

## Details

**Details** in the room's controls swaps the body for the document's other fields, on one page in the order your schema gives them. The title stays where it is, and the arrow or Esc goes back to the writing.

- **Simple fields get the room's own inputs**: strings, text, numbers, booleans, dates, slugs and tag lists.
- **Everything else is Sanity's own input**, looking as it does in the rest of your Studio: references, images, files, arrays of objects, and lists of choices. With the [matching theme](../README.md#a-matching-studio-theme-optional) they sit closer to the room's look.
- **Your custom inputs are used as they are.** A field with its own `components.input` or `components.field` is never replaced.
- **List the Writing Room last in `plugins` if another plugin wraps every input.** For simple fields the room's inputs take the place of Sanity's, which ends Sanity's chain of input components there. A plugin listed before the Writing Room still wraps the room's inputs in Details; one listed after it, and a `form.components.input` in your own Studio config, does not. Everything still appears in the Structure form.
- **Your schema's rules apply**: `hidden`, `readOnly` and validation behave as they do in the standard form. Field groups are not shown as tabs; fieldsets are kept.
- A type with only a title and a body has no Details button.

Details are saved as you type, like the writing. If a required field blocks a publish, the room opens Details at that field.

If the Details view can't be shown in your Studio, the room says so and offers **Open in Structure** instead.

## The body

The editor is built from the body field's own type, so the room only offers what that type can store. A `blockContent` with headings, quotes, bullets, links and images gets exactly those: no code blocks, embeds or numbered lists in the Insert Menu, selection bubble or markdown shortcuts. The image description appears only when your image type has an `alt` field, and a caption only when it has a `caption` field: written in place when that field is text blocks, in an input when it is a string (see [Captions](#captions)).

**Choose an image** in the Insert Menu offers the same image sources as the **Select** menu on an image field in your Studio: the Studio's own uploads, Media Library if you've turned it on, and any a plugin adds. There is nothing to set up. The room follows `form.image.assetSources` and `form.image.directUploads` in your Studio config, and `options.sources` and `options.disableNew` on the body's image type, so a row the Studio wouldn't offer isn't offered in the room either. Each source opens in its own dialog, in your Studio's theme.

To offer the room's own blocks (YouTube/Vimeo/Spotify embeds, code blocks, section breaks), add them to your body type. The plugin registers them for you, under prefixed names that can't clash with yours:

```ts
import {writingRoomBlocks} from 'sanity-plugin-writing-room'

defineType({
  name: 'blockContent',
  type: 'array',
  of: [{type: 'block'}, {type: 'image'}, ...writingRoomBlocks],
})
```

Your site then renders them as `writingRoomEmbed`, `writingRoomCodeBlock` and `writingRoomSectionBreak`. (The starter `writingRoomSchemaTypes` uses the original names, `embed`, `codeBlock` and `sectionBreak`; the room handles both.)

### Code Blocks

A Code Block stores its code as `lines`: one plain text block for each line, with no formatting. That is what lets the Writer write code in place, with the same caret, selection and undo as the rest of the piece.

```json
{
  "_type": "writingRoomCodeBlock",
  "language": "typescript",
  "lines": [
    {"_type": "block", "style": "normal", "markDefs": [], "children": [{"_type": "span", "text": "const a = 1", "marks": []}]},
    {"_type": "block", "style": "normal", "markDefs": [], "children": [{"_type": "span", "text": "  return a", "marks": []}]}
  ]
}
```

On your site, join the lines to get the code back:

```tsx
import {toPlainText} from '@portabletext/react'

const components = {
  types: {
    writingRoomCodeBlock: ({value}) => (
      <pre data-language={value.language}>
        <code>{(value.lines ?? []).map((line) => toPlainText([line])).join('\n')}</code>
      </pre>
    ),
  },
}
```

In GROQ, `array::join(lines[].children[0].text, "\n")` gives the same string.

In the room: Enter starts a new line with the indentation of the line before it, Tab indents by two spaces, Shift+Tab takes one step of indentation off the line, and pasted text keeps its lines and indentation. To leave, press Enter a third time after two blank lines at the end (a line holding only its indentation counts as blank), or Cmd/Ctrl+Enter from anywhere. In the document form, the code is a plain text area.

**Before 0.8.0** a Code Block held its code in one `code` string. The room rewrites such a block as `lines` the first time it opens the document for writing, so there is nothing you have to run. Until a document has been opened, your site will still find `code` on it, so read both for a while (`value.code ?? …`), or convert everything at once with a migration:

```ts
// migrations/code-block-lines/index.ts — run with: npx sanity migration run code-block-lines
import {at, defineMigration, set, unset} from 'sanity/migrate'

const CODE_BLOCKS = ['codeBlock', 'writingRoomCodeBlock']
const key = () => crypto.randomUUID().replaceAll('-', '').slice(0, 12)

export default defineMigration({
  title: 'Code Blocks hold their code as lines',
  migrate: {
    object(node) {
      if (!CODE_BLOCKS.includes(node._type as string) || typeof node.code !== 'string') return undefined
      const lines = node.code.split(/\r\n|\r|\n/).map((text) => ({
        _type: 'block',
        _key: key(),
        style: 'normal',
        markDefs: [],
        children: [{_type: 'span', _key: key(), text, marks: []}],
      }))
      return [at('lines', set(lines)), at('code', unset())]
    },
  },
})
```

It runs as a dry run until you add `--no-dry-run`.

### Captions

An image or an Embed stores its caption as text blocks: plain lines that take bold, italic and links, and nothing else. That is what lets the Writer write a caption in place, under the picture, with the same caret, selection and undo as the rest of the piece.

```json
{
  "_type": "image",
  "asset": {"_type": "reference", "_ref": "image-abc-1600x1000-png"},
  "alt": "An empty desk under a window.",
  "caption": [
    {"_type": "block", "style": "normal", "markDefs": [], "children": [{"_type": "span", "text": "A desk, before the first sentence.", "marks": []}]}
  ]
}
```

On your site, render it as Portable Text, and leave it out when it has no words. The room keeps one empty line in every caption so there is somewhere to write, and an image or Embed that had no caption gets that empty line the first time its document is opened in the room for writing:

```tsx
import {PortableText, toPlainText} from '@portabletext/react'

const components = {
  types: {
    image: ({value}) => (
      <figure>
        <img src={urlFor(value).url()} alt={value.alt ?? ''} />
        {Array.isArray(value.caption) && toPlainText(value.caption).trim() && (
          <figcaption>
            <PortableText value={value.caption} />
          </figcaption>
        )}
      </figure>
    ),
  },
}
```

In GROQ, `pt::text(caption)` gives the caption as plain text.

In the room: Enter in a caption carries on in a new line below the image, pasted text arrives as plain text on the caption's one line, and Backspace at the start of a caption leaves the image where it is. Only the plugin's own `body` and Embed are stored this way. If your own image type has `caption` as a `string`, nothing changes: the room shows it in an input, as before.

**Before 0.9.0** a caption was one string. The room rewrites such a caption as text blocks the first time it opens the document for writing, so there is nothing you have to run. Until a document has been opened, your site will still find a string on it, so read both for a while (`typeof value.caption === 'string'`), or convert everything at once with a migration:

```ts
// migrations/captions-as-text/index.ts — run with: npx sanity migration run captions-as-text
import {at, defineMigration, set, unset} from 'sanity/migrate'

// Only the types whose caption your schema now declares as text blocks.
const CAPTIONED = ['image', 'embed', 'writingRoomEmbed']
const key = () => crypto.randomUUID().replaceAll('-', '').slice(0, 12)

export default defineMigration({
  title: 'Captions are text blocks',
  migrate: {
    object(node) {
      if (!CAPTIONED.includes(node._type as string) || typeof node.caption !== 'string') return undefined
      const text = node.caption.replace(/\s*[\r\n]+\s*/g, ' ').trim()
      if (!text) return at('caption', unset())
      return at(
        'caption',
        set([
          {
            _type: 'block',
            _key: key(),
            style: 'normal',
            markDefs: [],
            children: [{_type: 'span', _key: key(), text, marks: []}],
          },
        ]),
      )
    },
  },
})
```

It runs as a dry run until you add `--no-dry-run`. Leave `image` out of the list if images elsewhere in your dataset keep a string caption.

Blocks of your own that the room doesn't know (a `callout`, a product card…) keep their place in the text as a quiet placeholder: the Writer can move or delete them, and **Edit in Structure** opens that block in the standard form.

## Labels and URLs

The Lobby's **New** button starts a document of your type ("New Post"); with several types it asks which. Recent writing lists them together. The room names each type with its schema `title` ("Case Study"). If a name comes out wrong, set it yourself:

```ts
writingRoom({
  types: ['post', {type: 'news', title: 'News', pluralTitle: 'News'}],
})
```

| Option | Default | What it does |
|---|---|---|
| `types` | `['post']` | The document types the room writes, as names or `{type, title?, pluralTitle?, fields?}`. |
| `types[].title` | the schema type's `title` | What one is called: "New Case Study". |
| `types[].pluralTitle` | `title` made plural | What several are called: "Case Studies". |
| `types[].fields` | detected | `{title?, body?, slug?, publishedAt?, image?}`: field names, when the room guesses wrong. |

The first type is the default: its documents open at `/writing-room/<id>`, the others at `/writing-room/<type>/<id>`. A Studio with one type keeps short URLs, and links to it keep working if you add more types later, as long as it stays first.

If a type in `types` isn't in your schema, or has no title or body the room can find, the room leaves it out and says why in the browser console. Slugs are unique within a type, so a Post and a Case Study can both be `hello-world`.
