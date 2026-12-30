<script setup lang="ts">
/** Who is signed in to the market, and the way in, out and gone. */
import { onMounted, ref } from "vue"
import { useI18n } from "vue-i18n"
import { AppButton } from "@/shared/ui"
import { useMarketStore } from "@/data/market/store"
import { useMarketActions } from "@/features/market/composables/useMarketActions"

const { t } = useI18n()
const market = useMarketStore()
const actions = useMarketActions()

// Shown while the Google account picker is up, so a sign-in that never comes
// back is visible as such instead of looking like a dead button.
const signingIn = ref(false)

async function signIn() {
  if (signingIn.value) return
  signingIn.value = true
  try {
    await actions.ensureSignedIn()
  } finally {
    signingIn.value = false
  }
}

onMounted(() => market.init())
</script>

<template>
  <p class="status">
    {{
      market.user
        ? t("market.signedInAs", { name: market.user.name })
        : market.authChecked
          ? t("market.signInHint")
          : t("market.checkingAccount")
    }}
  </p>
  <div v-if="market.user" class="buttons">
    <AppButton size="md" @click="market.signOut()">{{ t("market.signOut") }}</AppButton>
    <AppButton size="md" variant="danger" @click="actions.deleteAccount()">
      {{ t("market.deleteAccount") }}
    </AppButton>
  </div>
  <div v-else-if="market.authChecked" class="buttons">
    <AppButton size="md" :disabled="signingIn" @click="signIn">
      {{ signingIn ? t("market.signingIn") : t("market.signIn") }}
    </AppButton>
  </div>
</template>

<style scoped>
.status {
  margin: calc(var(--sp-2) * -1) 0 0;
  font-size: var(--fs-sm);
  line-height: 1.4;
  color: var(--text-muted);
}
.buttons {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2);
  max-width: 420px;
}
.buttons > * {
  flex: 1;
}
</style>
