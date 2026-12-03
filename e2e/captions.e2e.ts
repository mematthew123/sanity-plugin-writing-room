import {expect, expectDraft, test} from './fixtures'
import {Room} from './room'

/** One pixel. The same bytes every run, so the dataset only ever holds one of it. */
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

type Span = {text: string; marks?: string[]}
type Block = {
  _type: string
  _key: string
  caption?: unknown
  children?: Span[]
  asset?: {_ref?: string}
}
const blocks = (draft: Record<string, unknown>) => draft.body as Block[]
const text = (block: Block | undefined) =>
  (block?.children ?? []).map((child) => child.text).join('')
const captionOf = (draft: Record<string, unknown>, type = 'image') =>
  blocks(draft).find((block) => block._type === type)?.caption as Block[] | string | undefined
const paragraph = (key: string, words: string) => ({
  _type: 'block',
  _key: key,
  style: 'normal',
  markDefs: [],
  children: [{_type: 'span', _key: `${key}-span`, text: words, marks: []}],
})

test.describe('a caption', () => {
  test('is written under the picture, and Enter carries on below it', async ({
    page,
    makePost,
    content,
  }) => {
    const asset = await content.assets.upload('image', PIXEL, {filename: 'e2e-pixel.png'})
    const post = await makePost({
      fields: {
        body: [
          paragraph('before', 'Before the picture.'),
          {
            _type: 'image',
            _key: 'picture',
            asset: {_type: 'reference', _ref: asset._id},
            alt: 'A pixel',
          },
          paragraph('after', 'After the picture.'),
        ],
      },
    })
    const room = new Room(page)
    await room.open(post)

    const caption = room.body.locator('[data-calm-block="picture"] [data-caption]')
    await expect(caption).toBeVisible()
    await caption.click()
    await page.keyboard.type('A single pixel')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Carrying on.')

    await expectDraft(content, post.id, (draft) => {
      const caption = captionOf(draft) as Block[]
      expect(caption).toHaveLength(1)
      expect(text(caption[0])).toBe('A single pixel')
      expect(
        blocks(draft).map((block) => (block._type === 'block' ? text(block) : block._type)),
      ).toEqual(['Before the picture.', 'image', 'Carrying on.', 'After the picture.'])
      expect(blocks(draft)[1]).toMatchObject({alt: 'A pixel', asset: {_ref: asset._id}})
    })
  })

  test('is reached with the arrow keys, from the line below', async ({page, makePost, content}) => {
    const asset = await content.assets.upload('image', PIXEL, {filename: 'e2e-pixel.png'})
    const post = await makePost({
      fields: {
        body: [
          {
            _type: 'image',
            _key: 'picture',
            asset: {_type: 'reference', _ref: asset._id},
            alt: 'A pixel',
          },
          paragraph('after', 'After.'),
        ],
      },
    })
    const room = new Room(page)
    await room.open(post)

    await room.body.getByText('After.').click()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.type('From below')

    await expectDraft(content, post.id, (draft) => {
      expect(text((captionOf(draft) as Block[])[0])).toBe('From below')
      expect(text(blocks(draft)[1])).toBe('After.')
    })
  })

  test('gives a picture with no caption an empty one once, and what is typed beside it stays as typed', async ({
    page,
    makePost,
    content,
  }) => {
    const asset = await content.assets.upload('image', PIXEL, {filename: 'e2e-pixel.png'})
    const post = await makePost({
      fields: {
        body: [
          paragraph('before', 'Before.'),
          {
            _type: 'image',
            _key: 'picture',
            asset: {_type: 'reference', _ref: asset._id},
            alt: 'A pixel',
          },
          {_type: 'embed', _key: 'video', url: 'https://youtu.be/dQw4w9WgXcQ'},
          paragraph('after', 'After'),
        ],
      },
    })
    const room = new Room(page)
    await room.open(post)
    await expect(room.body.locator('[data-calm-block="picture"] [data-caption]')).toBeVisible()

    // The editor keeps a line to write on in every caption, and the document comes to hold it too.
    let settled: string | undefined
    await expectDraft(content, post.id, (draft) => {
      for (const type of ['image', 'embed']) {
        const caption = captionOf(draft, type) as Block[]
        expect(caption).toHaveLength(1)
        expect(text(caption[0])).toBe('')
      }
      settled = draft._rev as string
    })
    // Once, not every time the page and the document are compared.
    await page.waitForTimeout(4_000)
    expect((await content.getDocument(`drafts.${post.id}`))?._rev).toBe(settled)

    // Typed across several of those waits, so a settling that moved the caret or the text would show.
    await room.body.getByText('After').click()
    await page.keyboard.press('End')
    const sentence = ' the picture, a sentence typed slowly enough to be interrupted.'
    await page.keyboard.type(sentence, {delay: 70})

    await expectDraft(content, post.id, (draft) => {
      expect(text(blocks(draft).at(-1))).toBe(`After${sentence}`)
      expect(text(blocks(draft)[0])).toBe('Before.')
    })
    await expect(room.body.getByText(`After${sentence}`)).toBeVisible()
  })

  test('that is still a string is rewritten as text when the piece is opened', async ({
    page,
    makePost,
    content,
  }) => {
    const asset = await content.assets.upload('image', PIXEL, {filename: 'e2e-pixel.png'})
    const post = await makePost({
      fields: {
        body: [
          paragraph('before', 'Before.'),
          {
            _type: 'image',
            _key: 'picture',
            asset: {_type: 'reference', _ref: asset._id},
            alt: 'A pixel',
            caption: 'An old caption',
          },
          {
            _type: 'embed',
            _key: 'video',
            url: 'https://youtu.be/dQw4w9WgXcQ',
            caption: 'An old song',
          },
        ],
      },
    })
    const room = new Room(page)
    await room.open(post)

    await expect(room.body.locator('[data-calm-block="picture"] [data-caption]')).toHaveText(
      'An old caption',
    )
    await expect(room.body.locator('[data-calm-block="video"] [data-caption]')).toHaveText(
      'An old song',
    )
    await expectDraft(content, post.id, (draft) => {
      for (const [type, words] of [
        ['image', 'An old caption'],
        ['embed', 'An old song'],
      ] as const) {
        const caption = captionOf(draft, type) as Block[]
        expect(Array.isArray(caption), `${type} caption is text blocks`).toBe(true)
        expect(text(caption[0])).toBe(words)
      }
    })
  })
})
