# Roadmap

**Goal.** A calm, full-screen place to write in any Sanity Studio, set up with one line: `writingRoom({types: ['post']})`. The room reads everything else from the Studio's own schema.

## Next

### Sorting, out of experimental

Paste a whole piece into an empty document and the room offers to sort it into the title and Details (see [Sorting a pasted piece](./guide/sorting.md)). It shipped in 0.6.0 as an experiment, built and tried by hand in Calm Editor. Before the label comes off:

- [ ] **More captures.** Real clipboard captures from Notion and Word, and more pieces, so the confidence floors are measured and not guessed. `pnpm sorting:eval` runs them; so far it has twelve, from Google Docs and markdown.
- [ ] **No token.** A way to prove who is calling the route for a Writer signed in by cookie. Today Sorting needs a token.
- [ ] **The rest of the browser tests:** the hold (and Esc to stop it) and the paste into the title. The offer, the sort, Undo and a route that fails are covered (`e2e/sorting.e2e.ts`).
- [ ] **In the pictures:** the offer, the hold and the sorted message in `pnpm shots` and `pnpm vrt`.

### Scheduling

- [ ] **By hand and in the pictures.** The browser tests schedule, lock, unlock and go live against a real project. Still to do: try Preview on a locked document against a real site, and add the schedule panel and the locked room to `pnpm shots` and `pnpm vrt`.
- [ ] **Details when scheduling from Structure.** Studio's "Schedule publish" doesn't settle the slug or stamp the date as the room does. A plugin can't wrap it (Studio's own scheduled drafts plugin runs after every other and puts its action back), so the choice is an action a Studio adds in its own config, or leaving it.

### The room

- [ ] **Try it by hand in a real Studio:** writing, the Insert Menu on a `blockContent` body, publishing, Preview. Everything since the extraction is covered by tests and builds, not by someone writing in it.
- [ ] **Sanity's inputs in the room's theme.** In Details, references, images and arrays take the Studio's theme, so they only match the room in a Studio that uses `sanity-plugin-writing-room/theme`. Wrap them in the room's theme without making `@sanity/themer` a required dependency.

### Testing and compatibility

- [ ] **Browser tests in CI.** The tests (`pnpm e2e`) exist and the CI job is written; it needs a test project and the three `SANITY_E2E_*` secrets to do anything.
- [ ] **Widen the `sanity` range?** 6.12.0 through 6.21.x pass the smoke test with `--loose` (6.12 is the first release on App SDK v3 and `@portabletext/editor` 8); 6.11 and older get a second SDK and editor copy. Try writing, publishing and previewing in a 6.12 Studio before lowering the peer from `^6.22.0`.
- [ ] **Auto-updates.** Revisit the `autoUpdates: false` requirement whenever Sanity ships an App SDK that shares context with an auto-updated Studio.

### Being found

- [ ] A **Sanity Exchange** listing.

## Done

What each release changed is in the [changelog](./CHANGELOG.md). In short:

- **The plugin** (November 2026): extracted from the Calm Editor template, then moved into this repository, so Calm Editor installs it from npm like any other Studio.
- **Zero config in any Studio:** `types`, with each type's title, body, slug, published date and cover image found in the schema. The editor follows each body's own allowed blocks, shows a placeholder for a block it doesn't know, and registers its own block types under prefixed names. Setup problems explain themselves.
- **Details in the room:** every field that isn't the title or the body, edited without leaving. The room's own inputs for simple fields; Sanity's form for the rest.
- **Scheduling:** publish at a time chosen in the room, through Sanity's Scheduled Drafts, wherever the Studio has them. A scheduled document is locked and shows what will go live.
- **Sorting, as an experiment** (0.6.0): off until it's set up. It places the Writer's words and picks among answers that exist, and never writes.
- **Look and feel:** fonts shipped with the plugin, tokens scoped to the room, an `accent` option, and an optional matching theme (`sanity-plugin-writing-room/theme`).
- **Tests:** CI on every pull request; a smoke test against the declared minimum and the latest `sanity`, standalone and embedded in Next.js, with guards against a second App SDK or `@portabletext` copy; browser tests in a logged-in Studio (`pnpm e2e`); visual regressions (`pnpm vrt`); a pre-push hook that runs what CI runs.
- **Releases:** Changesets, published from CI through npm trusted publishing, with provenance. A release tells the site, which takes the new version and rebuilds its docs.
- **The site and the docs:** [writingroom.studio](https://writingroom.studio), with a landing page, the docs and the changelog, all made from what the package publishes. A short README with the room's picture, and the reference pages in [`guide/`](./guide/README.md).

## Decisions

- **Name: `sanity-plugin-writing-room`, unscoped.** It follows Sanity's `sanity-plugin-*` convention, so people find it on npm and the Sanity Exchange.
- **Zero config is the goal.** Setup is the `types` list. Anything the room can read from the schema, it reads; options exist only to override what it detects.
- **The plugin never registers your names.** It doesn't add `post` or `body`; it works with the document types you already have. It registers its own block types under prefixed names (`writingRoomEmbed`), so they can't clash. `writingRoomSchemaTypes` is an optional starter you register yourself.
- **Its own repository** (2026-11-10), public, so the package has provenance and working links. The design tokens and embed parsing are copies (`src/tokens.ts`, `src/embed.ts`) of the ones Calm Editor's Reading Site uses; keep them in step by hand.
