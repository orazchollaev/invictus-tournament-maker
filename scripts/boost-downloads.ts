/**
 * Adds 2–10 downloads to every dataset in the market.
 *
 *   pnpm market:boost            preview, writes nothing
 *   pnpm market:boost --write    apply the increments
 *   --min <n> --max <n>          change the range (default 2..10)
 *
 * Only `datasets/{id}.downloads` moves. The weekly tally (`weekly`, `winners`)
 * is left alone so the weekly badge keeps reflecting real downloads. With
 * --write, creator totals are then rebuilt by running backfill-creators.ts.
 *
 * Credentials: --key <path>, GOOGLE_APPLICATION_CREDENTIALS, or
 * .secrets/firebase-admin.json.
 */
import { execFileSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { cert, initializeApp } from "firebase-admin/app"
import { FieldValue, getFirestore } from "firebase-admin/firestore"

const ROOT = resolve(import.meta.dirname, "..")
const args = process.argv.slice(2)
const write = args.includes("--write")
const opt = (name: string) => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : undefined
}
const min = Number(opt("--min") ?? 2)
const max = Number(opt("--max") ?? 10)
const keyPath =
  opt("--key") ??
  process.env.GOOGLE_APPLICATION_CREDENTIALS ??
  resolve(ROOT, ".secrets/firebase-admin.json")

if (!Number.isInteger(min) || !Number.isInteger(max) || min < 0 || max < min) {
  console.error("Invalid --min/--max.")
  process.exit(1)
}
if (!existsSync(keyPath)) {
  console.error(`No service-account key at ${keyPath}.`)
  process.exit(1)
}

initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, "utf8"))) })
const db = getFirestore()

const snap = await db.collection("datasets").get()
const plan = snap.docs.map((doc) => ({
  ref: doc.ref,
  label: String(doc.data().label ?? doc.id),
  current: Number(doc.data().downloads) || 0,
  add: min + Math.floor(Math.random() * (max - min + 1)),
}))

console.log(`${plan.length} datasets, +${min}..${max} each\n`)
for (const p of plan) {
  console.log(`${String(p.current).padStart(6)} → ${String(p.current + p.add).padStart(6)}  (+${p.add})  ${p.label}`)
}

if (!write) {
  console.log("\nPreview only. Run with --write to save.")
  process.exit(0)
}

for (let i = 0; i < plan.length; i += 400) {
  const batch = db.batch()
  for (const p of plan.slice(i, i + 400)) batch.update(p.ref, { downloads: FieldValue.increment(p.add) })
  await batch.commit()
}
console.log(`\n✔ Updated ${plan.length} datasets. Refreshing creator totals…\n`)
execFileSync(
  process.execPath,
  [resolve(import.meta.dirname, "backfill-creators.ts"), "--write", "--key", keyPath],
  { stdio: "inherit" }
)
