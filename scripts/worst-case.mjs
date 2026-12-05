// The room against the worst realistic writing, instead of the kind writing it was designed with.
//
//   node scripts/worst-case.mjs seed    draft documents (ids starting `worst-`) in the dataset from .env.local
//   node scripts/worst-case.mjs clear   removes them, and their two pictures
//
// Drafts only: nothing is published, so no webhook runs. Open the dev Studio's Lobby afterwards;
// they are the most recent, so they are what it shows. Each value is one a Writer could really
// produce, or the longest the schema lets through.
import {existsSync} from 'node:fs'
import {createClient} from '@sanity/client'
import {PNG} from 'pngjs'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')

const projectId = process.env.SANITY_STUDIO_PROJECT_ID
const dataset = process.env.SANITY_STUDIO_DATASET
const token = process.env.SANITY_E2E_TOKEN
if (!projectId || !dataset || !token) {
  console.error('Set SANITY_STUDIO_PROJECT_ID, SANITY_STUDIO_DATASET and SANITY_E2E_TOKEN in .env.local (see .env.example).')
  process.exit(1)
}

const ID_PREFIX = 'worst-'
const PICTURES = {tall: 'worst-tall.png', wide: 'worst-wide.png'}
const client = createClient({projectId, dataset, token, apiVersion: '2026-05-04', useCdn: false, perspective: 'raw'})

let key = 0
const next = () => `w${key++}`
const block = (style, text, extra = {}) => ({
  _type: 'block',
  _key: next(),
  style,
  markDefs: [],
  children: [{_type: 'span', _key: next(), text, marks: []}],
  ...extra,
})
const line = (text) => block('normal', text)

const LONG_URL =
  'https://example.com/workspaces/acme/projects/q3-launch/docs/9f8e7d6c5b4a?tab=comments&filter=unresolved&sort=newest'
const COMPOUND = 'Donaudampfschifffahrtsgesellschaftskapitänsmützenabzeichen'

function picture(width, height) {
  const png = new PNG({width, height})
  for (let i = 0; i < png.data.length; i += 4) {
    const y = Math.floor(i / 4 / width)
    const shade = 200 - Math.floor((y / height) * 60)
    png.data.set([shade, shade - 20, shade - 45, 255], i)
  }
  return PNG.sync.write(png)
}

function documents(tall, wide) {
  const image = (asset, alt, caption) => ({
    _type: 'image',
    _key: next(),
    asset: {_type: 'reference', _ref: asset},
    ...(alt && {alt}),
    ...(caption && {caption: [line(caption)]}),
  })
  return [
    {
      _id: 'one-letter',
      _type: 'post',
      title: 'J',
      body: [line('Hello')],
    },
    {
      _id: 'empty',
      _type: 'post',
    },
    {
      _id: 'spaces',
      _type: 'post',
      title: '   ',
      body: [line('A title of three spaces, typed and forgotten.')],
    },
    {
      _id: 'rtl',
      _type: 'post',
      title: 'نور الهدى عبد الرحمن: ملاحظات من الطريق إلى حلب (٢٠٢٦)',
      body: [
        line('كتبتُ هذه الملاحظات في القطار، بين محطة وأخرى، وأنا أراجع ما قاله لي Seán O’Brien-Ó Súilleabháin عن الطريق.'),
        block('blockquote', 'الواجهة يجب أن تكون هناك حين تبحث عنها، وأن تختفي حين لا تفعل.'),
      ],
    },
    {
      _id: 'field-note',
      _type: 'fieldNote',
      title: '👩🏽‍💻 Đặng Thị Ngọc Hân — ghi chú thực địa ở Đồng bằng sông Cửu Long',
      body: [line('Ngày đầu tiên ở Cần Thơ. Mưa suốt buổi sáng.'), line('王秀英在下午三点到了，我们一起去了水上市场。')],
      rating: 0.1 + 0.2,
      featured: true,
      day: '1970-01-01',
      mood: 'restless',
    },
    {
      _id: 'link-title',
      _type: 'post',
      title: LONG_URL,
      body: [line(LONG_URL), line('IMG_20250914_183022_HDR_portrait_edited_edited.HEIC')],
      slug: {_type: 'slug', current: 'x'.repeat(96)},
    },
    {
      _id: 'everything',
      _type: 'post',
      title: `${COMPOUND}: what Aleksandra Wiśniewska-Kowalczyk and Christopher Alexander Montgomery III found along the Rhine–Main–Danube canal, 1992–2026`,
      slug: {
        _type: 'slug',
        current: 'donaudampfschifffahrtsgesellschaftskapitaensmuetzenabzeichen-what-aleksandra-wisniewska-kowalczy',
      },
      excerpt:
        `${COMPOUND} is one word. ` +
        'So is the address this was first posted at, bartholomew.fitzgerald@northwind-industries-holdings.example.com, which nobody shortened. '.repeat(6),
      tags: [
        'customer-feedback-from-enterprise-onboarding',
        'Benachrichtigungseinstellungen',
        'design',
        'frontend',
        'q3',
        'urgent',
        'needs-review',
        'Paramètres de confidentialité et de sécurité',
        '🦊',
        'نور',
        'a',
        '<script>alert(1)</script>',
      ],
      body: [
        line(`${LONG_URL} is where this started, and ${COMPOUND} is how far it went.`),
        block('h2', `${COMPOUND}skonferenzprotokoll`),
        line(
          'Bartholomew wrote from bartholomew.fitzgerald@northwind-industries-holdings.example.com to say the file was called “Q3 Board Deck — FINAL (revised) v12 [approved by legal].pdf”, and that 0.1 + 0.2 had come to 0.30000000000000004 again. '.repeat(
            3,
          ),
        ),
        block('blockquote', `<script>alert(1)</script> &amp; **bold** — typed, not meant. ${LONG_URL}`),
        block('normal', 'customer-feedback-from-enterprise-onboarding/benachrichtigungseinstellungen/IMG_20250914_183022_HDR_portrait_edited_edited.HEIC', {
          listItem: 'bullet',
          level: 2,
        }),
        image(tall, '', `A caption that runs on: ${LONG_URL}`),
        image(wide, 'The canal at Kelheim, from the bridge, looking east in the last light of a long day in October.'),
        {
          _type: 'codeBlock',
          _key: next(),
          language: 'shell',
          lines: [
            line(`curl -sS -X POST "${LONG_URL}" -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" --data '{"a":1}' | jq '.result[] | select(.status == "unresolved")'`),
            line(''),
            line('\t\techo done'),
          ],
        },
        {
          _type: 'embed',
          _key: next(),
          url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf&index=42&t=1284s&pp=iAQB8AUB',
          caption: [line(`${COMPOUND}, filmed from the lock at Riedenburg.`)],
        },
        {_type: 'embed', _key: next(), url: 'https://example.com/not-a-provider-the-room-knows/at-all'},
        {_type: 'sectionBreak', _key: next(), kind: 'break'},
        ...Array.from({length: 120}, (_, index) =>
          line(
            `Paragraph ${index + 1}. ` +
              'The boat left at six, and by seven the fog had come down over the water so that the far bank was a rumour. '.repeat(4),
          ),
        ),
      ],
    },
  ]
}

async function pictureIds() {
  return client.fetch('*[_type == "sanity.imageAsset" && originalFilename in $names]._id', {
    names: Object.values(PICTURES),
  })
}

async function clear() {
  const ids = await client.fetch(
    '*[string::startsWith(_id, $published) || string::startsWith(_id, $drafts)]._id',
    {published: ID_PREFIX, drafts: `drafts.${ID_PREFIX}`},
  )
  if (ids.length > 0) {
    const sweep = client.transaction()
    for (const id of ids) sweep.delete(id)
    await sweep.commit()
  }
  for (const id of await pictureIds()) await client.delete(id).catch(() => undefined)
  return ids.length
}

async function seed() {
  await clear()
  const tall = await client.assets.upload('image', picture(640, 4500), {filename: PICTURES.tall})
  const wide = await client.assets.upload('image', picture(4000, 200), {filename: PICTURES.wide})
  const made = []
  for (const {_id, ...document} of documents(tall._id, wide._id)) {
    await client.create({...document, _id: `drafts.${ID_PREFIX}${_id}`})
    made.push(`${ID_PREFIX}${_id}`)
  }
  return made
}

const command = process.argv[2]
if (command === 'seed') {
  for (const id of await seed()) console.log(id)
} else if (command === 'clear') {
  console.log(`Removed ${await clear()} documents.`)
} else {
  console.error('Usage: node scripts/worst-case.mjs seed|clear')
  process.exit(1)
}
