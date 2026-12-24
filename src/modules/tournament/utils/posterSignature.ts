import type { ComputedRef, InjectionKey } from "vue"

/** The user's name or channel, handed from the skin to the foot of whichever image it dresses. */
export const POSTER_SIGNATURE: InjectionKey<ComputedRef<string>> = Symbol("poster-signature")
