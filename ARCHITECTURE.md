# Architecture

How this codebase is organised, and the rules that keep it that way. If you are adding
code and wondering "where does this go?", the answer is here.

The short version lives in [`CLAUDE.md`](CLAUDE.md). This document explains the
reasoning behind it.

---

## Top level

Seven folders, one on top of the other. A file may import from its own folder and from the
ones below it, never from above:

```
src/
  main.ts         Startup.
  app/            App.vue, the route table, the layout (header, bottom nav, onboarding,
                  error boundary) and what only startup uses.
  pages/          One folder per screen, with everything only that screen uses.
  features/       Parts that more than one screen uses, one folder per subject.
  data/           What is kept: Pinia stores, saving and loading, remote APIs.
  shared/         Knows nothing about this app's screens or stores.
    ui/           Design-system primitives. The ONLY place reka-ui may be imported.
    composables/  App-wide composables (haptics, dialogs, ads, back button).
    constants/  i18n/  lib/
  domain/         Pure football logic and its types. No Vue, no stores, no DOM.

  admin/          The admin console (announcements), a second page of the build at /admin/.
  assets/style/   Global CSS: design tokens, base/elements/layout/utilities. Nothing else.
  examples/       Bundled sample data (JSON).
```

The tests are in `tests/`, next to `src/`. See Testing.

`domain/` is the heart of the app and the part with the most tests. It stays free of Vue and
framework concerns so it can be tested as plain functions.

### Where does this go?

Ask in this order and stop at the first yes:

1. Is it a football rule, with no Vue and no IO? `domain/`
2. Does it keep, save, load or fetch something? `data/<subject>/`
3. Does only one screen use it? `pages/<screen>/`
4. Do several screens use it? `features/<subject>/`
5. Would it make sense in a completely different app? `shared/`

Start in the page. When a second screen needs the same thing, move it to a feature then, not
before.

### Inside the domain

One folder per subject:

```
src/domain/
  types/        The shapes everything is written in: player, team, tournament. They import
                nothing but each other, the crest's own types and facesjs's face type.
  core/         What everything else stands on: ids, power, periods, match iteration,
                table rules and tiebreakers, venues.
  formats/      One tournament format per file: bracket, double elimination, groups,
                league, Swiss, league play-off, redrawn rounds.
  draw/         Pots, draw rules, the ceremony's plan, last season's draw.
  phases/       Stages and the custom format's phase graph: playing a fixture in any
                container, validation, building, advancing.
  simulation/   Playing matches: the goal model, extra time and shootouts, live
                matches, form, fatigue, injuries, Monte Carlo.
  manager/      The managed team: its fixtures, lineup, fatigue, status and career.
  season/       Around the matches: calendar, promotion, links, transfers, awards, Elo.
  events/       Match reports: goals, cards, substitutions, ratings.
  crest/        The generated club crests.
  index.ts      The public surface. Code outside the domain imports from "@/domain".
```

Inside the domain, a file imports the file it needs (`@/domain/core/power`), never the
`index.ts` barrel — that would make every file depend on every other.

---

## Inside a page, feature or data folder

A `.vue` file and a `.ts` file never share a folder. Every feature and page is split by kind:

```
src/features/fixtures/
  components/     .vue files, and a .css that two or more of them share
  composables/    use*.ts, may be reactive
  utils/          every other .ts: pure helpers, constants.ts, types.ts
```

A page's folder holds its `XPage.vue` at the top and the same three folders next to it. A
folder that would be empty is left out. `data/` has no `.vue` files, so its folders are flat.

A file outside `composables/` must not be reactive: it will be read as a plain function.

When one part of a page grows its own set of components, give that part a subfolder
(`pages/tournament/components/new-season/`, `pages/teams/components/crest/`). Name it after
what it does.

### Pages

| Folder                                     | Screen                                   |
| ------------------------------------------ | ---------------------------------------- |
| `tournaments`, `create-tournament`         | The list, and the form that makes one    |
| `tournament`, `tournament-settings`        | One tournament, and its settings         |
| `simulation`                               | Results of a Monte Carlo run             |
| `teams`, `team`, `team-compare`, `ranking` | The list, one team, two teams, Elo       |
| `players`, `player`                        | The list, one player                     |
| `history`, `tournament-history`            | All competitions, and the seasons of one |
| `market`, `settings`, `guide`, `not-found` |                                          |

A page never imports another page. A page component picks what to show and passes it on.
State machines live in composables, one per subject (`useNewSeason`, `usePlayoffDraw`,
`usePhaseStart` behind the tournament page), and every one of them opens the same draw
ceremony through `useCeremony`. A form edited by several components shares its draft with
`provide`/`inject` (`provideCreateDraft`) rather than through dozens of props.

### Features

| Folder                                                         | Subject                                                             |
| -------------------------------------------------------------- | ------------------------------------------------------------------- |
| `match`                                                        | One match: entering it, playing it live or as a manager, its report |
| `bracket`, `standings`, `fixtures`                             | The three ways to look at a stage                                   |
| `draw`                                                         | Manual draws and the draw ceremony                                  |
| `format`, `phases`                                             | Format settings, and the custom format's phase editor               |
| `manager`                                                      | The managed team: lineup, tactics, career                           |
| `stats`, `awards`, `poster`                                    | Statistics, awards, and the images that get shared                  |
| `teams`, `players`                                             | Badges, crests, pickers and the forms several screens open          |
| `market`, `music`, `pro`, `support`, `announcements`, `winter` |                                                                     |

A feature may use another one, but only one way: if `manager` imports `match`, `match` never
imports `manager`. When that gets in the way, the file in question usually belongs in the
other folder. There is no `common` feature: what several features need has an owner, or it is
`shared/`, `data/` or `domain/`.

### Data

One folder per subject. `store.ts` is its Pinia store. Saving, remote calls, constants and
types lie next to it. Team, player and tournament types are the domain's (`@/domain/types`).

`data/tournament/store/` is the pattern for a store that has outgrown one file: `index.ts` is
the composition root that wires everything and holds no rules of its own. Two kinds of file
sit next to it:

- **Slices** — one set of rules each, taking the tournament id first: `create.ts`
  (one action per format), `seasons.ts`, `crud.ts` (find, rename, reset, delete), `tiers.ts`,
  `play.ts` (results and simulation, in every format), `groups.ts`,
  `third-place.ts`, `scoring.ts`, `phases.ts`, …
- **Machinery** — what every action goes through: `library.ts` (the list and its saving),
  `transaction.ts` (one action, one draft, one commit), `undo.ts`, `matchStats.ts` (reports
  written after a result), `managedPlay.ts` (the manager's own fixtures) and `fixtures.ts`
  (the manager's own result, and playing a whole tournament). `index.ts` marks which
  actions are queries, simulations and draws; a mark on an unknown action is a type error.

If an action needs more than dispatching across slices, it belongs in a slice. A rule about the
tournament itself (is it finished, what does a reset clear) belongs in `domain/`.

`data/tournament/persistence/` is the library on disk: `records.ts` (the format), `saveQueue.ts`
(every write), `load.ts`, `meta.ts`, `replaceLibrary.ts` (delete everything, restore a backup).

**Adding a setting** takes two lines: its type in `data/settings/types.ts` and its start value
in `defaults.ts`. The store, saving and "reset all" pick it up from there. If it changes
something outside the store, add that to `effects.ts`.

### Long forms

A form with many fields lists them once, as an interface plus a function that returns their
start values, and makes the refs with `refsOf` (`shared/composables/refsOf.ts`). See
`pages/create-tournament/utils/createValues.ts` and
`pages/tournament-settings/utils/settingsValues.ts`.

**One way to play a fixture.** A match is named by a `FixtureRef` (group, league, knockout
or third place, plus `phaseId` in a custom format or `tierIdx` in a pyramid). Every result
and simulation goes through `domain/phases/stages.ts`, which finds the container and
settles what follows from it. Never add a second action for "the same thing in a phase".

---

## Imports

**Always use the `@/` alias.** It is configured in both `vite.config.ts` and
`tsconfig.json`.

```ts
// good
import type { Team } from "@/domain/types/team"
import { AppButton } from "@/shared/ui"

// bad — deep relative imports break when a file moves
import type { Team } from "../../domain/types/team"
```

Single-level relative imports (`./Sibling.vue`, `../types`) are fine and preferred for
files inside the same folder or its parent — they read as "next to me". Two levels or
more (`../../`) means you have left your neighbourhood: use `@/`.

`no-restricted-imports` enforces this.

### Direction

```
app, admin  →  pages  →  features  →  data  →  shared  →  domain
```

An import may skip levels but never goes back up. Pages do not import each other, features do
not form a cycle, and no two files import each other at runtime.

dependency-cruiser checks this in `pnpm lint:deps`, which `pnpm lint` runs. The rules are in
`.dependency-cruiser.mjs`, and there are no exceptions.

When two stores seem to need each other, the action that needs both is a file of its own next
to them. Deleting a team has to look at the tournaments, so it is `data/teams/deleteTeam.ts`
and not an action of the teams store.

### No barrels

Import the file you need:

```ts
import MatchScoreModal from "@/features/match/components/MatchScoreModal.vue"
```

A folder has no `index.ts` that re-exports its files: it has to be kept up by hand, it hides
which file is meant, and it loads the whole folder for one component. The exceptions are
`shared/ui`, `shared/constants` and `domain`, whose `index.ts` is their public surface.

---

## UI components

### reka-ui is confined to `src/shared/ui/`

Nothing else imports `reka-ui` directly. They compose the wrappers in
`shared/ui` instead — `AppModal`, `AppSelect`, `AppTabs`, `AppToggle`,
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

Everything in `src/shared/ui/` is prefixed `App`. Other components are named after
their subject (`BracketMatchCard` in `features/bracket/components/`), so a search for the name finds it.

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

All tests are in `tests/` at the root of the project, run by Vitest. Its folders follow `src/`,
without the `components/`, `composables/` and `utils/` level:

```
src/domain/formats/league.ts                       tests/domain/formats/league.test.ts
src/features/match/composables/useManagerMatch.ts  tests/features/match/useManagerMatch.test.ts
```

A test imports the code through `@/` and a shared fixture through `@tests/`
(`@tests/domain/helpers`). Never put a test inside `src/`.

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
