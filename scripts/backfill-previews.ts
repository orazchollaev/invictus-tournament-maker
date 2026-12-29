/**
 * Gives market listings published without one their `preview`: the first three
 * teams, whose crests the community list shows.
 *
 *   pnpm market:previews            preview, writes nothing
 *   pnpm market:previews --write    write the missing ones
 *
 * Run once when the crests go live, and again now and then: older app versions
 * keep publishing without a preview. The app validates previews when it reads
 * them, so this only copies. Same shape as src/data/market/preview.ts.
 *
 * Credentials: --key <path>, GOOGLE_APPLICATION_CREDENTIALS, or
 * .secrets/firebase-admin.json.
 */
import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { gunzipSync } from "node:zlib"
import { cert, initializeApp } from "firebase-admin/app"
import { getFirestore } from "firebase-admin/firestore"

const ROOT = resolve(import.meta.dirname, "..")
const args = process.argv.slice(2)
const write = args.includes("--write")
const flag = args.indexOf("--key")
const keyPath =
  (flag >= 0 ? args[flag + 1] : undefined) ??
  process.env.GOOGLE_APPLICATION_CREDENTIALS ??
  resolve(ROOT, ".secrets/firebase-admin.json")

if (!existsSync(keyPath)) {
  console.error(`No service-account key at ${keyPath}. See scripts/announce.ts for how to get one.`)
  process.exit(1)
}

initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, "utf8"))) })
const db = getFirestore()

const snap = await db.collection("datasets").get()
const missing = snap.docs.filter((doc) => doc.data().preview === undefined)
console.log(`${missing.length} of ${snap.size} datasets have no preview\n`)

// Twenty at a time: payloads run to several hundred kilobytes each.
for (let i = 0; i < missing.length; i += 20) {
  await Promise.all(
    missing.slice(i, i + 20).map(async (doc) => {
      const label = doc.data().label
      try {
        const payload = (await db.collection("payloads").doc(doc.id).get()).data()?.data
        const { teams } = JSON.parse(gunzipSync(Buffer.from(payload, "base64")).toString("utf8"))
        const preview = JSON.stringify(teams.slice(0, 3))
        if (write) await doc.ref.update({ preview })
        console.log(`${String(preview.length).padStart(6)} chars  ${label}`)
      } catch (e) {
        console.error(`  FAILED  ${label} (${doc.id}): ${e instanceof Error ? e.message : e}`)
        process.exitCode = 1
      }
    })
  )
}
console.log(write ? "\n✔ Done." : "\nPreview only. Run with --write to save.")
