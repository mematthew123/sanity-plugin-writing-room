# Contributing

How to run, test and release the plugin from this repository. How to use it is in the [README](README.md).

```sh
pnpm install
cp .env.example .env.local   # your project ID and dataset; once
pnpm dev         # a Studio at http://localhost:3333 using the plugin from src/
pnpm test        # Vitest
pnpm typecheck
pnpm lint
pnpm build       # tsdown → dist/
pnpm check       # the four above, as CI runs them
pnpm smoke       # pack, install into a fresh Studio, type-check and build it
pnpm e2e         # Playwright: the room in a real, logged-in Studio
pnpm sorting:eval  # Sorting against recorded pastes you keep locally (they aren't in the repo); calls the model, needs AI_GATEWAY_API_KEY
```

`pnpm install` points git at `.githooks`, so a push first runs `pnpm check` and then `pnpm smoke` at the oldest Sanity the plugin supports. `git push --no-verify` skips it once.

The dev Studio has Sorting turned on, and its dev server answers at `/api/sort`, so Sorting can be tried without a site: add `AI_GATEWAY_API_KEY` to `.env.local` and restart `pnpm dev`. Without the key the room still offers, and says it couldn't sort.

## Browser tests

`pnpm e2e` opens the dev Studio in Chromium and writes in the room: typing, Details, publishing. It needs `SANITY_STUDIO_DATASET` set in `.env.local` (the tests won't fall back to `production` on their own) and one more line:

```sh
SANITY_E2E_TOKEN=   # an Editor token for the project (sanity.io/manage → API → Tokens)
```

and the browser, once: `pnpm exec playwright install chromium`.

- **It writes real documents.** Each test makes its own Post, with an id starting `e2e-`, in the dataset from `.env.local`, and deletes it afterwards, published copy included. Anything an interrupted run leaves behind is removed at the start of the next run, once it's an hour old. Use a dataset you don't mind testing in.
- **Publishing is real too**: a test that publishes will fire the dataset's webhooks.
- It starts `pnpm dev` itself, or uses the one already running on port 3333.
- Without the token every test is skipped, with a line saying what to set.
- `pnpm e2e:ui` opens Playwright's own runner, to watch a test or step through it. After a failure, `pnpm exec playwright show-report` has the trace.

The dev Studio has a second kind of writing, **Field Note** (`e2e/field-note.ts`), for the tests: it has a number, a switch, a date, a list of choices and a required Details field, which the starter Post doesn't. The published plugin doesn't include it.

Tests live in `e2e/`, named `*.e2e.ts` (`*.phone.e2e.ts` for the ones that run at phone width only). `e2e/room.ts` knows where things are in the room; `e2e/fixtures.ts` signs in and makes each test its Post.

In CI they run on pushes and on pull requests from this repository, when the `SANITY_E2E_PROJECT_ID`, `SANITY_E2E_DATASET` and `SANITY_E2E_TOKEN` secrets are set; without them the job passes without running anything. The project needs `http://localhost:3333` as a CORS origin.

## Captures for the site

`pnpm shots` photographs the room for [writingroom.studio](https://writingroom.studio), in dark and light: stills as PNG and one short loop as MP4 (which needs `ffmpeg`). It uses the same `.env.local` and dev Studio as the browser tests, seeds the essay in `shots/essay.ts` as a draft Post (ids starting `shots-`), and removes it afterwards. Nothing is published.

```sh
pnpm shots                                                        # into shots/out, which git ignores
pnpm shots --out ../writingroom-studio/apps/web/src/assets/shots  # straight into the site
pnpm shots --project dark -g details                              # one capture, one scheme
```

The publish capture shows `demo.writingroom.studio` as the place the Post goes live; a dev Studio that was already running keeps its own `SANITY_STUDIO_PREVIEW_ORIGIN`, so stop it first.

## Visual regressions

`pnpm vrt` compares the room on your working tree against the commit where your branch left `main`. It checks that commit out into a git worktree of its own (kept in `~/.cache/sanity-plugin-writing-room-vrt`, with its own `node_modules`), starts a dev Studio from each, and captures the room in each state `pnpm shots` photographs, in a desktop and a phone window, light and dark. Each capture is compared two ways:

- **Styles**: the computed style and box of every element, keyed by its position in the DOM and never by class name. It covers the whole page, not just what fits in the window, and a renamed class or a rule that moved to another stylesheet only counts if the browser computed something different.
- **Pixels**: a screenshot of the window.

```sh
pnpm vrt                                   # everything: 8 states, 4 windows, about 3 minutes
pnpm vrt -g details --project phone-dark   # one state, one window
pnpm vrt --base-ref v0.4.0                 # against another commit
pnpm vrt --help
```

It exits 1 when anything differs, and writes `vrt/out/<run>/summary.md` (git ignores it): the differences grouped by property, with the base, candidate and diff images beside it. A capture that differs is taken again once before it counts, since a late font or image differs once and a regression differs every time.

It uses the same `.env.local`, essay and `shots-` ids as the captures above. The candidate is the dev Studio at `http://localhost:3333`, yours if it is running. The base Studio listens on port 3334, and the browser is pointed there whenever a base page asks for `localhost:3333`, so the project needs no other CORS origin. The states are in `vrt/capture.vrt.ts`; add one there when the room gains a state worth guarding.

`publishConfig` swaps `exports` from `src` to `dist` when the package is packed or published, so always publish with `pnpm publish`. Releases are made with Changesets; see [RELEASING.md](https://github.com/mematthew123/sanity-plugin-writing-room/blob/main/RELEASING.md).

`pnpm dev` runs the dev Studio in `sanity.config.ts`: the starter schema, `writingRoom({types: ['post']})` and the theme, with the plugin imported straight from `src/`, so edits reload as you save. It writes real documents, so point `.env.local` at a project and dataset you don't mind testing in, with `http://localhost:3333` as a CORS origin. Set `SANITY_STUDIO_PREVIEW_ORIGIN` to try Preview against a site with a draft-mode route. The dev Studio isn't part of the package, and isn't meant to be built (`sanity build` would write over `dist/`).

To try a change in a Studio of your own, install a packed tarball (`pnpm pack`, then `npm install ./sanity-plugin-writing-room-*.tgz`) rather than linking the folder: a linked plugin resolves its own copy of Sanity's App SDK, and the room can't start (see [Troubleshooting](guide/troubleshooting.md)).

How the room should look, behave and speak is written down in [DESIGN.md](https://github.com/mematthew123/sanity-plugin-writing-room/blob/main/DESIGN.md); read it before changing the interface. A test keeps its token values in step with `src/tokens.ts`.

`src/tokens.ts` and `src/embed.ts` are copies of the design tokens and embed parsing in the [Calm Editor](https://github.com/mematthew123/calm-editor) template, which shares them with its Reading Site. Keep the two in step.
