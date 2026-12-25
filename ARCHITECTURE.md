# Architecture

How this codebase is organised, and the rules that keep it that way. If you are adding
code and wondering "where does this go?", the answer is here.

The short version lives in [`CLAUDE.md`](CLAUDE.md). This document explains the
reasoning behind it.

---

## Top level

```
src/
  assets/style/   Global CSS: design tokens, base/elements/layout/utilities. Nothing else.
  components/
    layout/       App shell: header, bottom nav, logo, error boundary.
    ui/           Design-system primitives. The ONLY place reka-ui may be imported.
  composables/    App-wide composables (haptics, dialogs, status bar, push, swipe).
  constants/      App-wide constants, split by subject.
  admin/          The admin console (announcements), a second page of the build at /admin/.
  domain/         Pure football logic and its types. No Vue, no stores, no DOM.
  examples/       Bundled sample data (JSON).
  i18n/           vue-i18n setup and locale files.
  lib/            App-wide infrastructure adapters (IndexedDB storage, …).
  modules/        Feature modules. See below.
  router/         Route table.
```

`domain/` is the heart of the app and the only part with meaningful test coverage today.
It stays free of Vue and framework concerns so it can be tested as plain functions.

### Inside the domain

One folder per subject, each with its own `__tests__/`:

```
src/domain/
  types/        The shapes everything is written in: player, team, tournament. They import
                nothing but each other, the crest's own types and facesjs's face type.
  core/         What everything else stands on: ids, power, periods, match iteration,
                table rules and tiebreakers, venues.
  formats/      One tournament format per file: bracket, double elimination, groups,
                league, Swiss, league play-off, redrawn rounds.
  draw/         Pots, draw rules, the ceremony's plan, last season's draw.
  phases/       The custom format's phase graph: validation, building, advancing.
  simulation/   Playing matches: the goal model, extra time and shootouts, live
                matches, form, fatigue, injuries, Monte Carlo.
  season/       Around the matches: calendar, promotion, links, transfers, awards, Elo.
  events/       Match reports: goals, cards, substitutions, ratings.
  crest/        The generated club crests.
  index.ts      The public surface. Code outside the domain imports from "@/domain".
```

Inside the domain, a file imports the file it needs (`@/domain/core/power`), never the
`index.ts` barrel — that would make every file depend on every other.

---

## Module anatomy

Every module under `src/modules/` uses the same skeleton. Not every folder is required,
but when a module needs one, it uses **this** name:

```
src/modules/<name>/
  components/     Only .vue files. Subfolders group by feature, each with an index.ts barrel.
  composables/    Only use*.ts files. Anything that is not a composable does not live here.
  pages/          Route targets. One page per route.
  services/       IO and side effects: persistence, export, external APIs.
  store.ts        Pinia store — OR store/ for a store split into slices. Never both.
  utils/          Pure helpers. No Vue reactivity, no IO.
  constants.ts    Module-scoped constants.
  types.ts        Module-scoped types. Team, player and tournament types are the domain's.
```

Current modules: `announcements`, `core`, `history`, `market`, `music`, `players`,
`ranking`, `settings`, `teams`, `tournament`.

### Why these boundaries

- **`composables/` holds only `use*.ts`.** A file in there without the `use` prefix is a
  signal it is really a util or a service, and it will be read as reactive when it is not.
- **`utils/` is pure.** If it touches IndexedDB, the filesystem, or the network, it is a
  service.
- **`store.ts` XOR `store/`.** A store that has grown slices moves wholesale into
  `store/index.ts` + slice files. Having both a `store.ts` and a `store/` directory as
  siblings makes it ambiguous which one an import resolves to.

### Store slices

`modules/tournament/store/` is the reference pattern for a large store: `index.ts` is the
composition root that wires everything and holds no rules of its own. Two kinds of file
sit next to it:

- **Slices** — one set of rules each, taking the tournament id first: `crud.ts`,
  `seasons.ts`, `play.ts` (results and simulation, in every format), `groups.ts`,
  `third-place.ts`, `scoring.ts`, `phases.ts`, …
- **Machinery** — what every action goes through: `library.ts` (the list and its saving),
  `transaction.ts` (one action, one draft, one commit), `undo.ts`, `matchStats.ts` (reports
  written after a result), `managedPlay.ts` (the manager's own fixtures) and `fixtures.ts`
  (the manager's own result, and playing a whole tournament). `index.ts` marks which
  actions are queries, simulations and draws; a mark on an unknown action is a type error.

If an action needs more than dispatching across slices, it belongs in a slice.

**One way to play a fixture.** A match is named by a `FixtureRef` (group, league, knockout
or third place, plus `phaseId` in a custom format or `tierIdx` in a pyramid). Every result
and simulation goes through `domain/phases/stages.ts`, which finds the container and
settles what follows from it. Never add a second action for "the same thing in a phase".

### Pages

A page picks what to show and passes it on. State machines live in composables, one per
subject (`useNewSeason`, `usePlayoffDraw`, `usePhaseStart` behind the tournament page), and
every one of them opens the same draw ceremony through `useCeremony`. A form edited by
several components shares its draft with `provide`/`inject` (`provideCreateDraft`) rather
than through dozens of props.

---

## Imports

**Always use the `@/` alias.** It is configured in both `vite.config.ts` and
`tsconfig.json`.

```ts
// good
import type { Team } from "@/modules/teams/types"
import { AppButton } from "@/components/ui"

// bad — deep relative imports break when a file moves
import type { Team } from "../../modules/teams/types"
```

Single-level relative imports (`./Sibling.vue`, `../types`) are fine and preferred for
files inside the same folder or its parent — they read as "next to me". Two levels or
more (`../../`) means you have left your neighbourhood: use `@/`.

`no-restricted-imports` enforces this.

### Direction

Imports point one way, down:

- `domain/` imports nothing from the rest of `src/`, and no Vue, Pinia or UI library.
- Shared code (`components/ui`, `composables`, `constants`, `i18n`, `lib`) never imports a
  module.
- No two files import each other at runtime, directly or through others.

dependency-cruiser checks this in `pnpm lint:deps`, which `pnpm lint` runs. The rules are in
`.dependency-cruiser.mjs`. Violations older than the rules are listed in
`.dependency-cruiser-known-violations.json` so that only new ones fail. The list may only
get shorter: after fixing one, run `pnpm lint:deps:shrink`.

### Barrels

Every `components/` subfolder exports its components through an `index.ts`, one line
per component:

```ts
export { default as CreateFormatSelector } from "./CreateFormatSelector.vue"
```

Code in another folder imports from the folder, not the file. Siblings import each
other directly — a barrel between two files in the same directory buys nothing and
invites a cycle:

```ts
import { CreateFormatConfig, CreateFormatSelector } from "@/modules/tournament/components/create"
import MatchStatsModal from "./MatchStatsModal.vue" // from inside that same folder
```

`src/components/ui/index.ts` is the design-system barrel — 97% of UI imports go through
it, and that is the intended path.

---

## UI components

### reka-ui is confined to `src/components/ui/`

Feature modules must not import `reka-ui` directly. They compose the wrappers in
`components/ui` instead — `AppModal`, `AppSelect`, `AppTabs`, `AppToggle`,
`AppSortFilterMenu`, and so on.

The reason is drift: when three different modules each build their own Dialog on raw
`DialogRoot`, the close animation, escape handling, backdrop z-index and focus trap all
diverge silently. Wrapping once means fixing once.

If a wrapper does not cover a case, **extend the wrapper** — add a variant or a slot —
rather than reaching for the primitive in the feature module. Every bypass that has
been unwound so far turned out to be a copy of a wrapper plus one capability, dragging
a hundred-odd lines of duplicated popup CSS behind it.

### Which container

- `AppModal` — a drawer sliding in from the side. For a panel the user works inside.
- `AppSheet` — centred dialog on desktop, bottom sheet under 600px. For something
  transient the user acts on and dismisses. Size and stacking are props.
- `AppDialog` — the app-wide confirm/alert singleton, driven by `useDialog`. Not a
  general-purpose container; you do not place one yourself.

`AppSelect` covers both the short option list and, with `searchable`, the long one;
its `option` and `value` slots draw rows that are more than a label.
`AppSortFilterMenu` covers filter popovers, including ones with an extra section in
its `lead` slot.

Where an exception is genuinely justified, make it visible:

```ts
/* eslint-disable-next-line no-restricted-imports -- <why the wrapper cannot cover this> */
import { ComboboxRoot } from "reka-ui"
```

That way the exceptions are countable, and `pnpm lint` shows how many there are.

### Naming

Everything in `src/components/ui/` is prefixed `App`. Feature components are named after
their folder (`CreateFormatSelector` in `components/create/`, `BracketMatchCard` in
`components/bracket/`).

Templates use PascalCase for components (`vue/component-name-in-template-casing`).

### Hand-written primitives

`AppNumberInput`, `AppTable` and `AppColorPicker` are deliberately hand-written rather
than built on reka-ui. They work, they are tuned for touch, and porting them buys
consistency at the cost of real regression risk. Leave them alone unless there is a
concrete bug that the port fixes.

---

## Styling

Design tokens live in `src/assets/style/variables.css` and are re-pointed per theme by
`design.css`. **Use tokens, not literal colours** — `var(--surface-2)`, not `#1e2128`.
The codebase already has ~2550 token references; keep it that way.

Three places a style can live, in order of preference:

1. **`<style scoped>` in the component** — style used by exactly one component.
2. **A sibling `.css` file** — style shared by two or more components in the same folder.
   Import it with `<style scoped src="./bracket-viewport.css">`. Name the file after the
   folder it sits in.
3. **`src/assets/style/`** — tokens, resets, layout primitives and utility classes only.
   Anything global goes through `index.css`'s import chain, and `design.css` stays last
   because it re-points tokens set above it.

Do not add a fourth place.

---

## Testing

Tests live in `__tests__/` next to the code they cover, run by Vitest.

The domain's tests are the model: plain function tests, no mounting, no mocks beyond
fixtures. Store slices and non-trivial composables should follow it. UI components are
not unit-tested today — the value is in the domain and the store rules.

`pnpm build` runs `vue-tsc -b && vite build`. It does not run the tests: run `pnpm test`
before a release.

---

## File size

No lint rule caps this — the useful measure is per block, not per file, and a visually
rich card can honestly carry 300 lines of CSS. Judge it by hand: a component whose
script or template runs past a screenful or three is usually doing two jobs. Split the
second one into a child component or a composable.
