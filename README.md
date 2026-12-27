# AWS Services Map

An interactive map of 177 AWS services **and how they fit together**, drawn like a real architecture diagram. Built for preparing for eight AWS exams: both Foundational ones, all five Associate ones (Solutions Architect, Developer, CloudOps Engineer, Data Engineer and Machine Learning Engineer) and Solutions Architect Professional.

Live: https://aws-concept-map.sundbergsolutions.se

![The AWS Services Map with Lambda selected: its typed links drawn across the map, and its facts and relationships listed in the side panel](docs/screenshot.png)

## What you can do

- **Explore.** Hover a tile to see what it connects to. Select it for when to pick it, a concrete example, where it lives, what you manage, which exams name it, key facts and links.
- **Find a route.** Pick two services, and the map draws how one reaches the other, stop by stop, with other ways to get there. The map can fold to the stops alone, as it does on a phone.

  ![The route from Route 53 to Aurora, drawn through ELB and EC2 inside frames for the Region, the VPC and the Availability Zone, and read out in the side panel](docs/route.png)
- **Regroup.** The same tiles rearrange to answer different questions:
  | Group by | Shows |
  |----------|-------|
  | Architecture | The request path from top to bottom, with security and operations on the sides |
  | Where it lives | Nested Global, Region, VPC and Availability Zone frames, plus what sits outside the Region |
  | What you manage | From "you run the servers" to "nothing to size" |
  | Exam level | What each certification level adds, with AI Practitioner as a branch of its own |
- **See what AWS is closing.** Services closed to new customers or being shut down are drawn dashed, and a dot marks those that lose only a feature. Each notice says since when, what AWS recommends instead, where that comes from and when it was checked.
- **Work on what you mix up.** Wrong answers in practice collect into pairs, each with its own comparison: what sets the two apart and the questions that point to one or the other. It stays in your browser.
- **Filter by exam.** Keeps the services the official guide names, and describes the exam: what it covers, who it is for, domain weights and the passing score.
- **Learn concepts.** 87 pages on ideas that exams test apart from any one service, such as disaster recovery, loose coupling and RAG. Each has a diagram, a worked example (often with numbers or a piece of code), key terms, self-check questions and the tiles where the idea shows up. Together they touch every task statement of all eight exam guides. Browse them by theme, or by the domains of one exam.
- **Follow stories.** 24 architectures drawn step by step, each ending with the trade-off to remember.
- **Compare.** 27 sets of similar services with the clues that point to each one.
- **Practice.** 138 scenarios, answered by selecting a tile on the map.

Also: search (<kbd>/</kbd>), <kbd>Esc</kbd> to go back, <kbd>←</kbd>/<kbd>→</kbd> in stories, light and dark themes, a bottom sheet on small screens, full keyboard access and reduced-motion support.

URLs are shareable: `#service=lambda`, `#tour=data-lake&step=3`, `#compare=caching`, `#concept=rag`, `#route=route53.dynamodb`, `#view=practice`, each optionally with `&group=scope` and `&exam=saa`.

### Relationships with meaning

Each of the 463 relationships is directed, typed and reads as a sentence: _"API Gateway **invokes** Lambda"_.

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
scripts/                    # Icon sprite builder, and json-parts.mjs, which cuts content into what loads when
src/
├── main.ts                 # Wires store, views, router and keyboard shortcuts
├── types.ts                # Domain + app state types
├── conceptTypes.ts         # Concept page and figure types
├── assets/aws-icons.svg    # Generated icon sprite
├── config/                 # Categories, groupings, facets, relationship types, constants
├── data/
│   ├── services/*.json     # Service content, one file per category
│   ├── connections.json    # Typed, directed relationships
│   ├── notices.json        # What AWS is closing, with sources and check dates
│   ├── tours.json          # Stories
│   ├── comparisons.json    # Similar services and the clues that separate them
│   ├── concepts/*.json     # Ideas exams test apart from any one service, one file per theme
│   ├── questions.json      # Practice scenarios
│   ├── exams.json          # Descriptions, domains, scoring and services in scope
│   ├── index.ts, packs/    # What the map opens with, and what comes later
│   ├── library.ts          # Loads the packs: when a view needs one, else while the page is idle
│   ├── ways.ts             # Finds the way from one service to another
│   └── concepts.ts, graph.ts, search.ts, tours.ts
├── state/
│   ├── store.ts            # Tiny observable store
│   ├── actions.ts          # State transitions (pure patch builders)
│   ├── derive.ts, scenes.ts  # State → map view model (zones, tile states, edges)
│   ├── packs.ts, trip.ts   # Which packs a view needs; which route is shown
│   ├── quiz.ts             # Practice rounds
│   └── router.ts, url.ts   # URL hash ⇄ state
├── views/
│   ├── map/                # Zones and tiles (DOM), regroup animation, edges (SVG)
│   ├── panel/              # Explore, routes, concepts, stories, compare, practice and service pages
│   └── header.ts, search.ts, toolbar.ts, legend.ts
└── styles/                 # Tokens, layout and component CSS (index.css imports all)
```

Rendering is plain DOM + SVG, with no framework and no canvas. `derive.ts` computes what the map shows from the store state. Tiles are created once and moved between zones, so regrouping can animate every tile from its old place to its new one.

### What loads when

The map opens with what it draws: names, relationships and exams. Everything else is a separate file that loads when a view asks for it, or in the background once the page is idle: service pages, stories with comparisons and concept cards, practice questions, and the concepts of each theme. The content files are not split by hand. An import such as `services/ai.json?part=tile` gives only that part of each entry, and `scripts/json-parts.mjs` says which fields belong to which part. A new field of a service lands on its page unless you add it to `TILE_FIELDS` there.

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
  "example": "Someone specific uses it for something specific.",
  "keyPoints": ["Exam-relevant fact"],
  "extendedDescription": "Deeper explanation.",
  "resources": [{ "title": "Docs", "url": "https://docs.aws.amazon.com/..." }]
}
```

- `scope`: `global`, `regional`, `vpc`, `zonal` or `hybrid`
- `management`: `self`, `managed`, `serverless` or `control`

Then give it an icon in `scripts/icon-map.json`, rebuild the sprite (commands are at the top of `scripts/build-icons.mjs`), and add its id to the exams that name it in `exams.json`.

**Record a closure** in `src/data/notices.json`, under the service id:

```json
"sagemaker": [
  { "what": "Clarify", "closed": "2026-07-30", "instead": "Bedrock Evaluations", "url": "https://docs.aws.amazon.com/...", "checked": "2026-12-27" }
]
```

Leave out `what` when the whole service is closing. Add `sources` (a list of AWS URLs) when `url` alone does not show the date. `closed` is the day new customers are turned away and `ends` the day AWS ends support; give at least one. Labels follow from the dates. `exams` in the same file holds closures of things a guide names that have no tile. Compare against the [AWS service lifecycle pages](https://docs.aws.amazon.com/general/latest/gr/service-lifecycle.html).

**Add a relationship** to `src/data/connections.json`. It must read as `<from> <verb> <to>`:

```json
{ "from": "apigateway", "to": "lambda", "type": "invoke", "verb": "invokes" }
```

**Add a story** to `src/data/tours.json`. Each step links from the previous one unless `links` says otherwise (`[]` for none).

**Add a concept** to the file of its theme in `src/data/concepts/`. `tasks` names the task statements it covers per exam, main one first, such as `{ "saa": ["2.2"], "sap": ["4.2", "4.3"] }`. The first number is the domain it is listed under. Every concept has an `example` with a `situation` and a `solution`, and may have a `snippet` with a `caption`, a `language` and `code`. Every concept also has a `figure`:

| `kind` | Draws |
|--------|-------|
| `flow` | Steps in order, with service icons. `loop` leads the last step back to the first |
| `scale` | Options as bars along one `measure` |
| `nest` | Boxes inside boxes, outermost first |
| `split` | Two sides next to each other |
| `grid` | A small table. Cells listed in `mark` stand out |

The data tests (`src/data/data.test.ts`) catch dangling ids, invalid values, missing icons, long taglines, services with no relationships, questions that name their own answer and task statements that no concept covers.

### Exam scope

Machine Learning Engineer follows MLA-C02, which was still in beta in December 2026. An exam can carry a `status`, like a service, and shows it as a notice. Remove it once the exam is final, and check `questions` and `minutes` then.

`exams.json` follows the in-scope lists and domain pages of the official exam guides. AWS calls those lists non-exhaustive. Features count with their parent service, such as subnets with VPC. AI Practitioner is the exception: its guide names only VPC and PrivateLink, so the filter leaves out the other VPC features.

## Deployment

Static site on S3 + CloudFront, deployed by GitHub Actions on every push to `master`. See [DEPLOYMENT.md](DEPLOYMENT.md).

## Credits

Icons are [AWS Architecture Icons](https://aws.amazon.com/architecture/icons/), packaged by [aws-icons](https://www.npmjs.com/package/aws-icons). This is an independent study aid, not affiliated with or endorsed by AWS.

## License

MIT
