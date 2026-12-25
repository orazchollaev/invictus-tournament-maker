import { describe, expect, it } from "vitest"
import { createTournament, createPhase } from "@/domain"
import { makeTeams } from "@tests/domain/helpers"
import type { SavedFormat } from "@/data/tournament/savedFormats"
import {
  BACKUP_FORMAT,
  BackupError,
  buildBackup,
  knownSettings,
  packBackup,
  parseBackup,
  readBackup,
  type BackupContents,
} from "@/pages/settings/utils/backup"

const teams = makeTeams(4)
const cup = createTournament("Cup", teams)
const format = {
  id: "f1",
  name: "Mine",
  teamCount: 4,
  phases: [{ ...createPhase("knockout", { name: "KO", pos: { x: 0, y: 0 } }), isFinal: true }],
  phaseEdges: [],
} as SavedFormat

const contents: BackupContents = {
  teams,
  players: [],
  tournaments: [cup],
  active: cup.id,
  formats: [format],
  settings: { theme: "dark" },
}
const build = (over: Partial<BackupContents> = {}) =>
  buildBackup({ ...contents, ...over }, "4.5.0", new Date(0))

function reasonOf(text: string): string {
  try {
    parseBackup(text)
  } catch (error) {
    if (error instanceof BackupError) return error.reason
  }
  return "none"
}

describe("a backup read back", () => {
  it("carries everything that went into it", async () => {
    const { blob } = await packBackup(build())
    const back = await readBackup(new Uint8Array(await blob.arrayBuffer()))
    expect(back).toMatchObject({ format: BACKUP_FORMAT, active: cup.id, dropped: 0 })
    expect(back.teams).toHaveLength(4)
    expect(back.tournaments?.map((t) => t.name)).toEqual(["Cup"])
    expect(back.formats?.map((f) => f.name)).toEqual(["Mine"])
    expect(back.settings).toEqual({ theme: "dark" })
  })

  it("still reads files from before the format had a version", () => {
    const short = parseBackup(
      JSON.stringify({ t: { teams }, tm: { tournaments: [cup], active: cup.id } })
    )
    expect(short).toMatchObject({ format: 0, players: null, settings: null, formats: null })
    expect(short.tournaments).toHaveLength(1)

    const long = parseBackup(
      JSON.stringify({ teams: { teams }, tournament: { tournaments: [cup], active: null } })
    )
    expect(long.teams).toHaveLength(4)
    expect(long.tournaments).toHaveLength(1)
  })

  it("counts tournaments it cannot read and never points at one of them", () => {
    const raw = JSON.parse(build()) as { tm: { tournaments: unknown[]; active: string } }
    raw.tm.tournaments = [null, "x"]
    const back = parseBackup(JSON.stringify(raw))
    expect(back).toMatchObject({ dropped: 2, tournaments: [], active: null })
  })
})

describe("a file that is not a usable backup", () => {
  it("is refused as invalid", () => {
    expect(reasonOf("not json")).toBe("invalid")
    expect(reasonOf("[]")).toBe("invalid")
    expect(reasonOf('{"hello":1}')).toBe("invalid")
    expect(reasonOf('{"t":{"teams":"oops"}}')).toBe("invalid")
  })

  it("is refused as newer when a later version wrote it", () => {
    expect(reasonOf(JSON.stringify({ v: BACKUP_FORMAT + 1, t: { teams: [] } }))).toBe("newer")
  })
})

describe("knownSettings", () => {
  const current = { theme: "light", sound: true, order: ["a"], primaryColor: null }

  it("takes over settings of the same kind", () => {
    expect(
      knownSettings({ theme: "dark", sound: false, order: ["b"], primaryColor: "red" }, current)
    ).toEqual({ theme: "dark", sound: false, order: ["b"], primaryColor: "red" })
  })

  it("leaves out what is gone or changed its shape", () => {
    expect(
      knownSettings({ theme: 3, sound: null, order: {}, primaryColor: 1, retired: "x" }, current)
    ).toEqual(current)
  })
})
