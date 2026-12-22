# AWS Services Map

An interactive map of 146 AWS services **and how they fit together**, drawn like a real architecture diagram. Built for preparing for the Cloud Practitioner, Solutions Architect (Associate and Professional), Developer and CloudOps Engineer exams.

Live: https://aws-concept-map.sundbergsolutions.se

![The AWS Services Map with Lambda selected: its typed links drawn across the map, and its facts and relationships listed in the side panel](docs/screenshot.png)

## What you can do

- **Explore.** Hover a tile to see what it connects to. Select it for when to pick it, where it lives, what you manage, which exams name it, key facts and links.
- **Regroup.** The same tiles rearrange to answer different questions:
  | Group by | Shows |
  |----------|-------|
  | Architecture | The request path from top to bottom, with security and operations on the sides |
  | Where it lives | Nested Global, Region, VPC and Availability Zone frames, plus what sits outside the Region |
  | What you manage | From "you run the servers" to "nothing to size" |
  | Exam level | What each certification level adds |
- **Filter by exam.** Keeps the services the official guide names, and shows domain weights and the passing score.
- **Follow stories.** 16 architectures drawn step by step, each ending with the trade-off to remember.
- **Compare.** 16 sets of similar services with the clues that point to each one.
- **Practice.** 68 scenarios, answered by selecting a tile on the map.

Also: search (<kbd>/</kbd>), <kbd>Esc</kbd> to go back, <kbd>←</kbd>/<kbd>→</kbd> in stories, light and dark themes, a bottom sheet on small screens, full keyboard access and reduced-motion support.

URLs are shareable: `#service=lambda`, `#tour=data-lake&step=3`, `#compare=caching`, `#view=practice`, each optionally with `&group=scope` and `&exam=saa`.

### Relationships with meaning

Each of the 345 relationships is directed, typed and reads as a sentence: _"API Gateway **invokes** Lambda"_.

| Type | Color | Meaning |
|------|-------|---------|
| Network | violet | Routes, carries or hosts traffic |
| Triggers | amber | Starts work: events, messages, API calls |
| Data | blue | Reads, writes, stores or moves data |
| Security | rose | Protects, encrypts or grants access |
| Operate | green | Monitors, deploys, scales or manages |

## Getting started

Requires Node.js 20+.

```bash
npm install
npm run dev        # http://localhost:3000
npm run test:run   # unit + DOM tests (Vitest, happy-dom)
npm run build      # type-check and build to dist/
```

## Project structure

```
scripts/                    # Icon sprite builder and its service → icon map
src/
├── main.ts                 # Wires store, views, router and keyboard shortcuts
├── types.ts                # Domain + app state types
├── assets/aws-icons.svg    # Generated icon sprite
├── config/                 # Categories, groupings, facets, relationship types, constants
├── data/
│   ├── services/*.json     # Service content, one file per category
│   ├── connections.json    # Typed, directed relationships
│   ├── tours.json          # Stories
│   ├── comparisons.json    # Similar services and the clues that separate them
│   ├── questions.json      # Practice scenarios
│   ├── exams.json          # Domains, scoring and services in scope
│   └── graph.ts, search.ts, tours.ts
├── state/
│   ├── store.ts            # Tiny observable store
│   ├── actions.ts          # State transitions (pure patch builders)
│   ├── derive.ts           # State → map view model (zones, tile states, edges)
│   ├── quiz.ts             # Practice rounds
│   └── router.ts, url.ts   # URL hash ⇄ state
├── views/
│   ├── map/                # Zones and tiles (DOM), regroup animation, edges (SVG)
│   ├── panel/              # Explore, stories, compare, practice and service pages
│   └── header.ts, search.ts, toolbar.ts, legend.ts
└── styles/                 # Tokens, layout and component CSS (index.css imports all)
```

Rendering is plain DOM + SVG, with no framework and no canvas. `derive.ts` computes what the map shows from the store state. Tiles are created once and moved between zones, so regrouping can animate every tile from its old place to its new one.

## Editing content

**Add a service** to `src/data/services/<category>.json` (key order = order within its zone):

```json
"service-id": {
  "name": "Short Name",
  "fullName": "Amazon Full Service Name",
  "tagline": "Two-three words",
  "category": "compute",
  "scope": "regional",
  "management": "serverless",
  "pickWhen": "The situation that calls for it.",
  "summary": "One or two sentences.",
  "keyPoints": ["Exam-relevant fact"],
  "extendedDescription": "Deeper explanation.",
  "resources": [{ "title": "Docs", "url": "https://docs.aws.amazon.com/..." }]
}
```

- `scope`: `global`, `regional`, `vpc`, `zonal` or `hybrid`
- `management`: `self`, `managed`, `serverless` or `control`
- `status` (optional): `{ "label", "note", "url" }` for services AWS has closed or is retiring

Then give it an icon in `scripts/icon-map.json`, rebuild the sprite (commands are at the top of `scripts/build-icons.mjs`), and add its id to the exams that name it in `exams.json`.

**Add a relationship** to `src/data/connections.json`. It must read as `<from> <verb> <to>`:

```json
{ "from": "apigateway", "to": "lambda", "type": "invoke", "verb": "invokes" }
```

**Add a story** to `src/data/tours.json`. Each step links from the previous one unless `links` says otherwise (`[]` for none).

The data tests (`src/data/data.test.ts`) catch dangling ids, invalid values, missing icons, long taglines, services with no relationships and questions that name their own answer.

### Exam scope

`exams.json` follows the in-scope lists and domain pages of the official exam guides. AWS calls those lists non-exhaustive. Features count with their parent service, such as subnets with VPC.

## Deployment

Static site on S3 + CloudFront, deployed by GitHub Actions on every push to `master`. See [DEPLOYMENT.md](DEPLOYMENT.md).

## Credits

Icons are [AWS Architecture Icons](https://aws.amazon.com/architecture/icons/), packaged by [aws-icons](https://www.npmjs.com/package/aws-icons). This is an independent study aid, not affiliated with or endorsed by AWS.

## License

MIT
