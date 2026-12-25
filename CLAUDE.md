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
  assets/style/   Global CSS only: tokens, base, layout, utilities.
  components/
    layout/       App shell (header, bottom nav, error boundary).
    ui/           Design-system primitives. Only place reka-ui may be imported.
  composables/    App-wide composables.
  constants/      App-wide constants, split by subject.
  admin/          Admin console, a separate entry point.
  domain/         Pure football logic and the types it is written in (types/player, team,
                  tournament). No Vue, no stores, no DOM, no import from the rest of
                  src. Well tested. Grouped into types, core, formats, draw,
                  phases, simulation, season, events, crest.
  i18n/           vue-i18n setup + locales.
  lib/            App-wide infrastructure adapters.
  modules/        Feature modules (announcements, core, history, market, music, players,
                  ranking, settings, teams, tournament).
  router/
```

Every module uses the same skeleton — use these names, not synonyms:

```
src/modules/<name>/
  components/     Only .vue. Subfolders group by feature, each with an index.ts barrel
                  of `export { default as X } from "./X.vue"` lines.
  composables/    Only use*.ts. Anything else is a util or a service.
  pages/          Route targets.
  services/       IO and side effects (persistence, export).
  store.ts        Pinia store — OR store/ when split into slices. Never both.
  utils/          Pure helpers. No reactivity, no IO.
  constants.ts
  types.ts        Only this module's own types. Team, player and tournament types live in
                  @/domain/types.
```

## Rules

**Imports** — always `@/`. `./sibling` and `../types` are fine; `../../` or deeper is not.

**Dependency direction** — `domain` imports nothing from the app; `components/ui`,
`composables`, `constants`, `i18n` and `lib` never import a module; no runtime import
cycles. `pnpm lint:deps` enforces it. Old violations are listed in
`.dependency-cruiser-known-violations.json`: never add to it, and run
`pnpm lint:deps:shrink` after fixing one.

**UI** — feature modules never import `reka-ui`. Compose the wrappers in
`@/components/ui`. If a wrapper does not cover the case, extend the wrapper; do not
rebuild the primitive in the feature module. A genuine exception gets an
`eslint-disable-next-line @typescript-eslint/no-restricted-imports -- <reason>`.

Containers: `AppModal` is the side drawer, `AppSheet` is the centred dialog that
becomes a bottom sheet on phones, `AppDialog` is the `useDialog` confirm singleton.
`AppSelect` takes `searchable` plus `option`/`value` slots for long or rich lists;
`AppSortFilterMenu` takes a `lead` slot for an extra filter section.

**Naming** — `src/components/ui/*` is prefixed `App`. Templates use PascalCase for
components.

**Styling** — three places, in order: `<style scoped>` for one component; a sibling
`.css` file named after its folder, imported via `<style scoped src="./x.css">`, when
2+ components in that folder share it; `src/assets/style/` for tokens and globals only.
Use `var(--token)`, never literal hex.

**Size** — not linted. A long `<style>` is often fine; a long script or template
usually means two jobs. Split the second one out.

**Tests** — `__tests__/` next to the code. The domain's tests are the model: plain
function tests, no mounting. Shared fixtures are in `src/domain/__tests__/helpers.ts`.

## Conventions

- Conventional Commits (commitlint + husky are wired up).
- Prettier + ESLint run on staged files via lint-staged.
- Order in SFCs: `<script>`, `<template>`, `<style>` (enforced).
