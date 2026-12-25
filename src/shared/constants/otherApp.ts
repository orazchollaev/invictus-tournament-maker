/**
 * The studio's other game: Invictus: National Manager. Offered in About and, now
 * and then, on launch (features/announcements/composables/useOtherApp.ts).
 */
export const OTHER_APP = {
  name: "Invictus: National Manager",
  icon: "/logo/inm-logo.webp",
  url: "https://play.google.com/store/apps/details?id=com.orazchollaev.invictusnationalmanager",
} as const

/** The prompt's first launch, how many launches apart it comes, and how many "no"s end it. */
export const OTHER_APP_PROMPT = {
  first: 6,
  every: 12,
  maxDeclines: 2,
  cooldownMs: 7 * 24 * 60 * 60 * 1000,
} as const

/**
 * Whether the prompt is due on this launch: the 6th, then every 12th. The support
 * prompt runs on the 4th and every 8th, so the two never share a launch.
 */
export function otherAppPromptDue(launches: number): boolean {
  const { first, every } = OTHER_APP_PROMPT
  return launches >= first && (launches - first) % every === 0
}
