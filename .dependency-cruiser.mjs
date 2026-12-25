// Import rules, checked by `pnpm lint:deps` (part of `pnpm lint`). See ARCHITECTURE.md.
//
// Violations that were there before a rule was added are listed in
// .dependency-cruiser-known-violations.json. New ones fail. After fixing an old
// one, run `pnpm lint:deps:shrink` to take it off the list.
/** @type {import('dependency-cruiser').IConfiguration} */
export default {
  forbidden: [
    {
      name: "domain-stands-alone",
      comment: "src/domain holds the football rules and types. Nothing in it imports the app.",
      severity: "error",
      from: { path: "^src/domain/" },
      to: { path: "^src/", pathNot: "^src/domain/" },
    },
    {
      name: "domain-has-no-framework",
      comment: "Domain code runs in workers and plain tests, so no Vue, Pinia or UI library.",
      severity: "error",
      from: { path: "^src/domain/" },
      to: { path: "node_modules/(vue|@vue|pinia|vue-router|vue-i18n|reka-ui)/" },
    },
    {
      name: "shared-is-below-data",
      comment: "src/shared knows no store, no feature and no screen.",
      severity: "error",
      from: { path: "^src/shared/" },
      to: { path: "^src/(data|features|pages|app|admin)/" },
    },
    {
      name: "data-is-below-features",
      comment: "Stores and saving know nothing about what shows them.",
      severity: "error",
      from: { path: "^src/data/" },
      to: { path: "^src/(features|pages|app|admin)/" },
    },
    {
      name: "features-are-below-pages",
      comment: "A feature is used by screens. It never reaches up into one.",
      severity: "error",
      from: { path: "^src/features/" },
      to: { path: "^src/(pages|app|admin)/" },
    },
    {
      name: "pages-stand-alone",
      comment: "A screen's folder is its own. What two screens need is a feature.",
      severity: "error",
      from: { path: "^src/pages/([^/]+)/" },
      to: { path: "^src/(pages|app|admin)/", pathNot: "^src/pages/$1/" },
    },
    {
      name: "no-feature-cycles",
      comment: "Features may use each other one way only, or neither can be changed alone.",
      severity: "error",
      scope: "folder",
      from: { path: "^src/features/" },
      to: { circular: true },
    },
    {
      name: "no-circular",
      comment: "Files that import each other at runtime load in an order nobody chose.",
      severity: "error",
      from: {},
      to: { circular: true, viaOnly: { dependencyTypesNot: ["type-only"] } },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: "^src/shared/i18n/locales/" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: { extensions: [".ts", ".vue", ".js", ".json"] },
  },
}
