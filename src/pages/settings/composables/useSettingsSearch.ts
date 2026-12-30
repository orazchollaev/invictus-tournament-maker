import { ref } from "vue"

/** Kept outside the page, so the results are still there on the way back from a category. */
const query = ref("")
/** Set by a category's search button: the settings page opens with the field focused. */
const wantsFocus = ref(false)

export function useSettingsSearch() {
  return { query, wantsFocus }
}
