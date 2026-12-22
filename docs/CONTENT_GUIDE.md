# VisionLab authoring & extension guide

This guide is the contract for adding or expanding modules, calculators, simulations,
diagrams and reference data. Everything is auto-discovered — you never edit a central
registry file.

## 1. Modules (knowledge base)

Location: `src/content/modules/<id>-<slug>/`

| File | Purpose |
|---|---|
| `meta.ts` | `export default` a `ModuleMeta` (see `src/content/types.ts`) |
| `content.md` | Markdown body (first part) |
| `part-2.md`, `part-3.md`, … | Optional continuation parts, concatenated after `content.md` in numeric order. Keep each file under ~10 KB so it is easy to edit and review. |

`meta.ts` may likewise import its `quiz`, `flashcards` and `exercises` arrays from
sibling files (e.g. `quiz.ts`) to keep files small.

Ids and slugs are fixed in `src/content/domains.ts` (`MODULE_INDEX`). To add a new
module, add it there first, then create the folder.

### meta.ts template

```ts
import type { ModuleMeta } from '@/content/types';

const meta: ModuleMeta = {
  id: 'm07',
  number: 7,
  slug: 'adc',
  title: 'Analog-to-Digital Conversion',
  summary: 'How the pixel voltage becomes a digital code: reference voltage, quantisation, bit depth, gain and storage.',
  domain: 'sensor',
  difficulty: 'intermediate',
  estimatedMinutes: 60,
  prerequisites: ['m06'],
  related: ['m08', 'm11', 'm13'],
  keyFormulas: [{ label: 'Ideal ADC code', latex: 'D = \\left\\lfloor \\frac{V_{in}}{V_{ref}} 2^{N} \\right\\rfloor', calcId: 'adc-quantization' }],
  calculators: ['adc-quantization'],
  simulations: ['adc', 'camera-sensor'],
  quiz: [ /* ≥ 8 QuizQuestion, ids like 'm07-q1' */ ],
  flashcards: [ /* ≥ 10 Flashcard, ids like 'm07-f1' */ ],
  exercises: [ /* ≥ 2 Exercise, ids like 'm07-e1', with full worked solutions */ ],
  references: [{ title: 'EMVA 1288 Release 4.0', url: 'https://www.emva.org/standards-technology/emva-1288/', source: 'EMVA' }],
  tags: ['adc', 'quantization', 'bit depth'],
};

export default meta;
```

Strings in `quiz`, `flashcards` and `exercises` are rendered as Markdown (math allowed).
Remember to double-escape backslashes in TS strings (`'\\frac'`), or use `String.raw`.

### Markdown rules

* **No H1.** The page title comes from `meta.title`.
* **`##` (H2) = chapter section.** H2s drive the table of contents and progress
  tracking. `###` subsections appear indented in the TOC.
* **Never put math, links or HTML in headings** (heading ids are derived from text).
  Inline code in headings is fine (`` ## `Mono12p` packing ``).
* Math: `$inline$` and display math on its own lines:
  ```
  $$
  E = h\nu = \frac{hc}{\lambda}
  $$
  ```
  Do not use `$` for currency — write "USD 500".
* Tables: GitHub-flavoured Markdown.
* Internal links: `/learn/<slug>`, `/learn/<slug>?s=<section-slug>`, `/calculators/<id>`,
  `/simulations/<id>`, `/formulas?f=<id>`, `/troubleshooting?p=<id>`, `/glossary`.
  Section slugs: lowercase, spaces → `-`, punctuation removed (GitHub style).
* External links open in a new tab automatically.

### Callouts (epistemic labelling)

VisionLab must always distinguish verified facts from models and estimates:

```
> [!VERIFIED] Baumer VCXU.2-57C datasheet
> Sensor: … (source link)

> [!PRINCIPLE]      general engineering principle
> [!MODEL]          simplified educational model
> [!CALCULATED]     value computed here from stated inputs
> [!ASSUMPTION]     assumption used in a calculation
> [!ESTIMATE]       estimated / representative value
> [!MEASURED]       experimentally measured value
> [!MISCONCEPTION]  common misconception and the correction
> [!WARNING] / [!TIP] / [!NOTE] / [!EXAMPLE]
```

The text after the marker on the first line becomes the callout title (optional).
Use `[!VERIFIED]` **only** with a cited source (link to the datasheet/standard). If a
specification cannot be verified, say so and use `[!ESTIMATE]` or `[!ASSUMPTION]`,
telling the reader to confirm against the current datasheet.

### Embedded widgets

````
```widget
calc:camera-bandwidth preset=2
```

```widget
sim:optical-bench
```

```widget
diagram:m03-thin-lens
```
````

### Diagrams

Static SVG diagrams are React components in `src/content/diagrams/<moduleId>-<name>.tsx`
with a default export. Use CSS variables so they work in light and dark mode:
`stroke="var(--ink)"`, `fill="var(--panel-2)"`, `var(--accent)`, `var(--muted)`,
`var(--ok)`, `var(--warn)`, `var(--bad)`, `var(--info)`, `var(--line)`. Wrap in
`<figure>` with a `<figcaption className="mt-2 text-center text-xs text-muted">`.
Give the `<svg>` a `viewBox`, `className="w-full h-auto"`, `role="img"` and an
`aria-label`.

### Learning methodology (required per module)

For each **major concept** in a module, cover the 15 engineering questions. The
recommended compact form is an "Engineering dossier" table:

| Aspect | Detail |
|---|---|
| What is it? | … |
| Why is it needed? | … |
| Physical / mathematical principle | … |
| Internal operation | … |
| Hardware involved | … |
| Algorithms / protocols | … |
| Input representation | … |
| Output representation | … |
| Interface to next component | … |
| Key engineering parameters | … |
| Selection & configuration | … |
| Common misconceptions | … |
| Limitations | … |
| Troubleshooting | … |
| Industrial use | … |

…followed by the in-depth explanation. Every module ends with these H2 sections:
`## Summary`, `## Revision questions` (numbered list; answers in the quiz/exercises).
Worked examples appear inline (use `> [!EXAMPLE]` or `### Worked example: …`).

## 2. Calculators

* Pure calculation functions: `src/lib/calc/<topic>.ts` with tests `<topic>.test.ts`.
* Definitions: `src/calculators/defs/NN-<id>.ts`, `export default` a `CalculatorDef`
  (`src/calculators/types.ts`). See `05-raw-image-size.ts` as the reference.
* `compute()` must be pure, throw `CalcValidationError(message, field)` for semantic
  errors, return `steps` with substituted LaTeX, and mark results `theoretical` /
  `practical` where the distinction exists.
* Reverse calculations use `modes` + per-input `modes` visibility + `modeFormulas`.
* Every preset must compute without error (enforced by the test suite).

## 3. Simulations

`src/simulations/<id>/meta.ts` (default `SimulationMeta`) and
`src/simulations/<id>/index.tsx` (default React component accepting `{ embedded?: boolean }`).
Put the simulation's maths in `src/lib/sim/<id>.ts` with unit tests. Always fill
`limitations` honestly.

## 4. Reference data

| File | Export | Type |
|---|---|---|
| `src/data/formulas.ts` | `FORMULAS` | `FormulaDef[]` |
| `src/data/glossary.ts` | `GLOSSARY` | `GlossaryTerm[]` |
| `src/data/troubleshooting.ts` | `TROUBLESHOOTING` | `TroubleshootingEntry[]` |
| `src/data/systemGraph.ts` | `GRAPH_NODES` | `GraphNode[]` |

All are indexed by global search automatically.

## 5. Shared UI

Use primitives from `@/components/ui` (`Card`, `Button`, `Slider`, `NumberField`,
`SelectField`, `Segmented`, `Tabs`, `Stat`, `Badge`, `Callout`, `TeX`, `CopyButton`,
`downloadText`) and semantic colour classes (`bg-panel`, `bg-panel-2`, `border-line`,
`text-ink`, `text-muted`, `text-accent`, `bg-accent-soft`, `text-ok/warn/bad/info`,
`bg-ok-soft` …). Never hard-code light-only colours.

## 6. Checks before committing

```bash
npm run typecheck
npm test
npm run build
npm run test:e2e
```
