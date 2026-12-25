# Invictus Tournament Maker

Vue 3 + TypeScript + Pinia + Capacitor. Football tournament simulator for browser and
Android. Package manager: **pnpm**.

Full reasoning behind these rules: [`ARCHITECTURE.md`](ARCHITECTURE.md).

## Commands

```bash
pnpm dev                # vite dev server on :2008
pnpm lint               # eslint + import rules (dependency-cruiser)
pnpm exec vue-tsc -b    # type check
pnpm test               # vitest run
pnpm build              # vue-tsc -b && vite build (does not run the tests)
```

## Where code goes

```
src/
  app/            App.vue, router, layout, startup only.
  pages/<screen>/     A screen and everything only it uses.
  features/<subject>/ What more than one screen uses (match, bracket, standings, fixtures,
                      draw, format, phases, manager, poster, teams, players …).
  data/<subject>/     Pinia store, saving, loading, remote APIs.
  shared/         ui, composables, constants, i18n, lib. Knows no store and no screen.
  domain/         Pure football logic and the types it is written in (types/player, team,
                  tournament). No Vue, no stores, no DOM. Well tested.
  admin/          Admin console, a separate entry point.
  assets/style/   Global CSS only: tokens, base, layout, utilities.
tests/            All tests, in folders that follow src/.
```

First yes wins: a football rule → `domain`; keeps, saves or fetches → `data`; one screen uses
it → that page; several screens → a feature; fits any app → `shared`.

Never put a `.vue` and a `.ts` file in the same folder. Inside a feature or a page:

```
components/     .vue, and a .css shared by several of them. A page's own XPage.vue stays
                at the top of its folder.
composables/    use*.ts. Only these may be reactive.
utils/          Every other .ts, constants.ts and types.ts included.
```

A part of a page that grows gets a subfolder named after what it does
(`components/new-season/`). `data/` folders are flat.

## Rules

**Imports** — always `@/`. `./sibling` and `../types` are fine; `../../` or deeper is not.
Import the file itself: no `index.ts` barrels except `shared/ui`, `shared/constants` and
`domain`.

**Dependency direction** — `app` → `pages` → `features` → `data` → `shared` → `domain`, never
back up. Pages never import each other; features may, one way only; no runtime import cycles.
`pnpm lint:deps` enforces it. One old violation is listed in
`.dependency-cruiser-known-violations.json`: never add to it, and run
`pnpm lint:deps:shrink` after fixing one.

**Playing a match** — every result and simulation, in every format, goes through
`domain/phases/stages.ts` with a `FixtureRef`. Do not add a second action for custom phases.

**UI** — nothing outside `shared/ui` imports `reka-ui`. Compose the wrappers in
`@/shared/ui`. If a wrapper does not cover the case, extend the wrapper; do not
rebuild the primitive elsewhere. A genuine exception gets an
`eslint-disable-next-line @typescript-eslint/no-restricted-imports -- <reason>`.

Containers: `AppModal` is the side drawer, `AppSheet` is the centred dialog that
becomes a bottom sheet on phones, `AppDialog` is the `useDialog` confirm singleton.
`AppSelect` takes `searchable` plus `option`/`value` slots for long or rich lists;
`AppSortFilterMenu` takes a `lead` slot for an extra filter section.

**Naming** — `src/shared/ui/*` is prefixed `App`. Templates use PascalCase for
components.

**Styling** — three places, in order: `<style scoped>` for one component; a sibling
`.css` file named after its folder, imported via `<style scoped src="./x.css">`, when
2+ components in that folder share it; `src/assets/style/` for tokens and globals only.
Use `var(--token)`, never literal hex.

**Size** — not linted. A long `<style>` is often fine; a long script or template
usually means two jobs. Split the second one out.

**Tests** — all in `tests/` at the project root, in folders that follow `src/`
(`tests/domain/formats/`, `tests/features/match/`). Never inside `src/`. The domain's tests
are the model: plain function tests, no mounting. Shared fixtures: `@tests/domain/helpers`.

## Conventions

- Conventional Commits (commitlint + husky are wired up).
- Prettier + ESLint run on staged files via lint-staged.
- Order in SFCs: `<script>`, `<template>`, `<style>` (enforced).
