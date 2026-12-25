import type { PhaseGraphError } from "@/engine"

type Translate = (key: string, params: Record<string, number | string>) => string

/**
 * What is wrong with a phase, in words. The Swiss draw's own rules are worded
 * once, next to the fixed Swiss format's settings, and shared from there.
 */
export function phaseErrorText(t: Translate, error: PhaseGraphError): string {
  const swissRule = error.code.startsWith("swiss.") ? error.code.slice("swiss.".length) : null
  return t(
    swissRule
      ? `tournament.create.swissConfig.errors.${swissRule}`
      : `tournament.phases.errors.${error.code}`,
    error.params ?? {}
  )
}
