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
      name: "shared-knows-no-feature",
      comment: "Shared code is below the features, so it cannot import one.",
      severity: "error",
      from: { path: "^src/(components/ui|composables|constants|i18n|lib)/" },
      to: { path: "^src/modules/" },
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
    exclude: { path: "__tests__|^src/i18n/locales/" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: { extensions: [".ts", ".vue", ".js", ".json"] },
  },
}
