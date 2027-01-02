import type { Component } from "vue"
import {
  BookOpen,
  CirclePlay,
  Database,
  Dices,
  Globe,
  Heart,
  Info,
  Music,
  Palette,
  Sparkles,
  Trophy,
  Tv,
} from "@lucide/vue"
import { tournamentColorVars, type ColorVars } from "@/shared/constants/tournamentColors"
import type { Settings } from "@/data/settings/types"

type KeysOf<T> = { [K in keyof Settings]: Settings[K] extends T ? K : never }[keyof Settings]
type ToggleKey = KeysOf<boolean> | "music.enabled" | "music.loop"
type RangeKey = KeysOf<number> | "music.volume"

interface Option {
  value: string
  label: string
  /** Named values for `label`. */
  args?: Record<string, unknown>
}

interface Base {
  /** i18n keys. */
  label: string
  desc?: string
  /** Extra words the search finds it by, Turkish and English; never shown. */
  keywords?: string
}
interface Toggle extends Base {
  type: "toggle"
  id: ToggleKey
  /** The switch this one depends on. */
  needs?: KeysOf<boolean>
}
interface Options extends Base {
  type: "options"
  id: keyof Settings
  options: Option[]
  /** Too wide to sit beside its label on a phone. */
  wide?: boolean
}
interface Range extends Base {
  type: "range"
  id: RangeKey
  min: number
  max: number
  step: number
  /** The i18n key of the word for a value. */
  word: (value: number) => string
}
/** Drawn by SettingRow with a control of its own. */
interface Custom extends Base {
  type: "custom"
  id:
    | "primaryColor"
    | "proThemes"
    | "proFonts"
    | "liveEventFilter"
    | "points"
    | "tiebreaker"
    | "account"
    | "backup"
}
/** A row that opens or does something, see useSettingActions. */
interface Action extends Base {
  type: "action"
  id: ActionId
  icon?: Component
  danger?: boolean
}
export type ActionId =
  | "track"
  | "market"
  | "reset"
  | "clear"
  | "language"
  | "pro"
  | "support"
  | "guide"
  | "tutorials"
  | "about"
export type SettingItem = Toggle | Options | Range | Custom | Action

export interface SettingGroup {
  /** Left out when the one setting inside says it all. */
  title?: string
  items: SettingItem[]
}
export interface SettingCategory {
  id: string
  title: string
  /** One line of what is inside. */
  contents: string
  note?: string
  icon: Component
  colors: ColorVars
  groups: SettingGroup[]
}

const color = (hex: string) => tournamentColorVars({ name: "", color: hex })

const LEGS: Option[] = [
  { value: "single", label: "common.single" },
  { value: "double", label: "common.double" },
]
const DRAWS: Option[] = [
  { value: "random", label: "common.random" },
  { value: "seeded", label: "common.seeded" },
  { value: "manual", label: "common.manual" },
]

function homeAdvantageWord(v: number) {
  const key = "settings.simulation.homeAdvantage"
  if (v === 0) return `${key}.neutral`
  if (v <= 4) return `${key}.slight`
  if (v <= 8) return `${key}.moderate`
  if (v <= 14) return `${key}.strong`
  return `${key}.dominant`
}

function surpriseWord(v: number) {
  const key = "settings.simulation.surpriseFactor"
  if (v === 0) return `${key}.predictable`
  if (v === 100) return `${key}.pureLuck`
  if (v < 40) return `${key}.mostlySkill`
  if (v > 60) return `${key}.upsetHeavy`
  return `${key}.balanced`
}

function volumeWord(v: number) {
  if (v === 0) return "music.volume.silent"
  if (v <= 25) return "music.volume.quiet"
  if (v <= 60) return "music.volume.gentle"
  return "music.volume.loud"
}

/** Every setting once, in the order it is shown. The pages and the search both read it. */
export const SETTING_CATEGORIES: SettingCategory[] = [
  {
    id: "appearance",
    title: "settings.appearance.title",
    contents: "settings.contents.appearance",
    icon: Palette,
    colors: color("#6d2a5f"),
    groups: [
      {
        title: "settings.groups.app",
        items: [
          {
            type: "options",
            id: "theme",
            label: "settings.appearance.theme.label",
            options: [
              { value: "light", label: "settings.appearance.theme.light" },
              { value: "dark", label: "settings.appearance.theme.dark" },
            ],
            keywords: "karanlık gece siyah beyaz mod mode night black white",
          },
          {
            type: "custom",
            id: "primaryColor",
            label: "settings.appearance.primaryColor.label",
            keywords: "tema rengi vurgu accent colour theme",
          },
          {
            type: "custom",
            id: "proThemes",
            label: "pro.themes",
            keywords: "tema altın stadyum okyanus retro siyah çim gold stadium ocean black pitch",
          },
          {
            type: "custom",
            id: "proFonts",
            label: "pro.fonts",
            keywords: "yazı tipi harf font typeface nunito montserrat roboto slab ibm plex",
          },
          {
            type: "toggle",
            id: "showTeamAbbr",
            label: "settings.display.teamAbbr.label",
            desc: "settings.display.teamAbbr.desc",
            keywords: "isim ad name short",
          },
          {
            type: "toggle",
            id: "winterEffects",
            label: "settings.winter.label",
            desc: "settings.winter.desc",
            keywords: "kar yılbaşı snow christmas",
          },
        ],
      },
      {
        title: "settings.groups.bracket",
        items: [
          {
            type: "options",
            id: "bracketStyle",
            label: "settings.display.bracketStyle.label",
            desc: "settings.display.bracketStyle.desc",
            options: [
              { value: "double-sided", label: "settings.display.bracketStyle.doubleSided" },
              { value: "classic", label: "settings.display.bracketStyle.classic" },
              { value: "auto", label: "settings.display.bracketStyle.auto" },
            ],
            wide: true,
            keywords: "eleme tablosu ağaç knockout tree",
          },
          {
            type: "options",
            id: "bracketQuality",
            label: "settings.display.bracketQuality.label",
            desc: "settings.display.bracketQuality.desc",
            options: [
              { value: "high", label: "settings.display.bracketQuality.high" },
              { value: "low", label: "settings.display.bracketQuality.low" },
            ],
            keywords: "grafik performans kasma hız graphics performance lag",
          },
          {
            type: "toggle",
            id: "bracketHighlightOnHover",
            label: "settings.display.bracketHover.label",
            desc: "settings.display.bracketHover.desc",
            keywords: "yol vurgusu highlight path",
          },
          {
            type: "toggle",
            id: "bracketConnectorColors",
            label: "settings.display.bracketConnectorColors.label",
            desc: "settings.display.bracketConnectorColors.desc",
            keywords: "bağlantı renkleri connector lines",
          },
        ],
      },
    ],
  },
  {
    id: "match",
    title: "settings.categories.match",
    contents: "settings.contents.match",
    icon: Tv,
    colors: color("#c42e25"),
    groups: [
      {
        title: "settings.groups.liveMatch",
        items: [
          {
            type: "options",
            id: "liveMatchSpeed",
            label: "liveMatch.settingsLabel",
            options: [1, 2, 4, 10].map((value) => ({
              value: String(value),
              label: "liveMatch.speedOption",
              args: { value },
            })),
            wide: true,
            keywords: "süre yavaş hızlı slow fast time",
          },
          {
            type: "custom",
            id: "liveEventFilter",
            label: "settings.display.liveEvents.label",
            keywords:
              "gol kart penaltı oyuncu değişikliği canlı goal card penalty substitution live",
          },
        ],
      },
      {
        title: "settings.groups.results",
        items: [
          {
            type: "toggle",
            id: "gradualReveal",
            label: "settings.display.gradualReveal.label",
            desc: "settings.display.gradualReveal.desc",
            keywords: "kademeli sonuç açılımı gradual reveal score",
          },
          {
            type: "toggle",
            id: "autoAdvanceFixtureStage",
            label: "settings.display.autoAdvanceFixtureStage.label",
            desc: "settings.display.autoAdvanceFixtureStage.desc",
            keywords: "fikstür otomatik ilerleme fixtures auto advance",
          },
        ],
      },
      {
        title: "settings.groups.celebration",
        items: [
          {
            type: "toggle",
            id: "drawCeremony",
            label: "drawCeremony.settingsLabel",
            keywords: "tören animasyon ceremony animation",
          },
          {
            type: "toggle",
            id: "confettiOnWin",
            label: "settings.display.confetti.label",
            keywords: "efekt kutlama kazanma effect win",
          },
        ],
      },
    ],
  },
  {
    id: "simulation",
    title: "settings.simulation.title",
    contents: "settings.contents.simulation",
    icon: Dices,
    colors: color("#1f4e9e"),
    groups: [
      {
        title: "settings.groups.matchResult",
        items: [
          {
            type: "range",
            id: "homeAdvantage",
            label: "settings.simulation.homeAdvantage.label",
            min: 0,
            max: 20,
            step: 1,
            word: homeAdvantageWord,
            keywords: "iç saha deplasman away stadium",
          },
          {
            type: "range",
            id: "surpriseFactor",
            label: "settings.simulation.surpriseFactor.label",
            min: 0,
            max: 100,
            step: 5,
            word: surpriseWord,
            keywords: "şans zorluk rastgele luck random upset difficulty",
          },
        ],
      },
      {
        title: "settings.groups.strength",
        items: [
          {
            type: "toggle",
            id: "usePlayerPower",
            label: "settings.simulation.usePlayerPower.label",
            desc: "settings.simulation.usePlayerPower.desc",
            keywords: "kadro squad",
          },
          {
            type: "toggle",
            id: "dynamicPower",
            label: "ranking.dynamicPower",
            desc: "ranking.dynamicPowerHint",
            keywords: "puan sıralama rating ranking",
          },
          {
            type: "toggle",
            id: "formFactorEnabled",
            label: "settings.simulation.formFactor.label",
            keywords: "son maçlar recent",
          },
          {
            type: "toggle",
            id: "moraleFactorEnabled",
            label: "settings.simulation.moraleFactor.label",
            desc: "settings.simulation.moraleFactor.desc",
            keywords: "seri streak",
          },
          {
            type: "toggle",
            id: "fatigueFactorEnabled",
            label: "settings.simulation.fatigueFactor.label",
            desc: "settings.simulation.fatigueFactor.desc",
            keywords: "rotasyon yorgun rotation tired",
          },
        ],
      },
      {
        title: "settings.groups.cards",
        items: [
          {
            type: "toggle",
            id: "redCardImpact",
            label: "settings.simulation.redCardImpact.label",
            desc: "settings.simulation.redCardImpact.desc",
            keywords: "ceza suspension",
          },
          {
            type: "toggle",
            id: "injuriesEnabled",
            label: "settings.simulation.injuries.label",
            keywords: "sakat injured",
          },
          {
            type: "toggle",
            id: "injuryFatigueImpact",
            label: "settings.simulation.injuryFatigueImpact.label",
            needs: "injuriesEnabled",
            keywords: "sakat yorgun tired",
          },
        ],
      },
    ],
  },
  {
    id: "tournament",
    title: "tournaments.newBtn",
    contents: "settings.contents.tournament",
    note: "settings.newTournament.intro",
    icon: Trophy,
    colors: color("#0b7264"),
    groups: [
      {
        title: "settings.groups.legs",
        items: [
          {
            type: "options",
            id: "groupLegMode",
            label: "settings.newTournament.groupStage.label",
            options: LEGS,
            keywords: "ayak rövanş tek çift leg home away",
          },
          {
            type: "options",
            id: "knockoutLegMode",
            label: "settings.newTournament.knockoutRounds.label",
            options: LEGS,
            keywords: "ayak rövanş tek çift leg home away",
          },
          {
            type: "options",
            id: "finalLegMode",
            label: "settings.newTournament.final.label",
            options: LEGS,
            keywords: "ayak rövanş tek çift leg home away",
          },
        ],
      },
      {
        title: "drawCeremony.title",
        items: [
          {
            type: "options",
            id: "newSeasonDrawType",
            label: "settings.newTournament.knockoutDraw.label",
            desc: "settings.newTournament.knockoutDraw.desc",
            options: DRAWS,
            wide: true,
            keywords: "torba seri başı pot seeding",
          },
          {
            type: "options",
            id: "newSeasonGroupDrawType",
            label: "settings.newTournament.groupDraw.label",
            options: DRAWS,
            wide: true,
            keywords: "torba seri başı pot seeding",
          },
          {
            type: "options",
            id: "newSeasonPlayoffSeedMode",
            label: "settings.newTournament.playoffSeeding.label",
            desc: "settings.newTournament.playoffSeeding.desc",
            options: [
              { value: "cross", label: "settings.newTournament.playoffSeeding.cross" },
              { value: "no-same-group", label: "settings.newTournament.playoffSeeding.noRematch" },
              { value: "random", label: "common.random" },
              { value: "manual", label: "common.manual" },
            ],
            wide: true,
            keywords: "playoff yerleşimi seeding",
          },
        ],
      },
      {
        title: "settings.groups.ranking",
        items: [
          {
            type: "custom",
            id: "points",
            label: "settings.newTournament.scoring.title",
            keywords: "galibiyet beraberlik mağlubiyet 3 puan win draw loss points",
          },
          {
            type: "custom",
            id: "tiebreaker",
            label: "settings.newTournament.tiebreaker.label",
            keywords: "averaj ikili gol eşitlik bozucu tablo goal difference head to head table",
          },
        ],
      },
    ],
  },
  {
    id: "sound",
    title: "settings.categories.sound",
    contents: "settings.contents.sound",
    icon: Music,
    colors: color("#f3b81f"),
    groups: [
      {
        title: "music.title",
        items: [
          {
            type: "toggle",
            id: "music.enabled",
            label: "music.enabled.label",
            keywords: "şarkı song",
          },
          {
            type: "range",
            id: "music.volume",
            label: "music.volume.label",
            min: 0,
            max: 100,
            step: 5,
            word: volumeWord,
            keywords: "volüm sound",
          },
          {
            type: "action",
            id: "track",
            label: "music.track.label",
            keywords: "şarkı kendi dosyan ekle yönet song own file add",
          },
          {
            type: "toggle",
            id: "music.loop",
            label: "music.loop.label",
            keywords: "döngü loop",
          },
        ],
      },
      {
        title: "settings.groups.effects",
        items: [
          {
            type: "toggle",
            id: "soundOnWin",
            label: "settings.display.sound.label",
            keywords: "şampiyon efekt champion",
          },
        ],
      },
    ],
  },
  {
    id: "data",
    title: "settings.categories.data",
    contents: "settings.contents.data",
    icon: Database,
    colors: color("#23452f"),
    groups: [
      {
        title: "settings.groups.market",
        items: [
          {
            type: "action",
            id: "market",
            label: "market.settingsOpenLabel",
            keywords: "takım lig indir team league download",
          },
          {
            type: "custom",
            id: "account",
            label: "market.account",
            keywords: "giriş çıkış hesap sil google sign login logout delete",
          },
        ],
      },
      {
        items: [
          {
            type: "custom",
            id: "backup",
            label: "settings.dataManagement.backup.label",
            desc: "settings.dataManagement.backup.desc",
            keywords:
              "kaydet geri yükle taşı telefon dışa içe aktar export import save restore move phone",
          },
        ],
      },
      {
        title: "common.reset",
        items: [
          {
            type: "action",
            id: "reset",
            label: "settings.resetSettings.label",
            desc: "settings.resetSettings.desc",
            keywords: "sıfırla reset",
          },
          {
            type: "action",
            id: "clear",
            label: "settings.dataManagement.clearAll.label",
            desc: "settings.dataManagement.clearAll.desc",
            danger: true,
            keywords: "temizle sıfırla clear delete",
          },
        ],
      },
    ],
  },
]

/** The plain list under the categories. */
export const MORE_ITEMS: SettingItem[] = [
  {
    type: "action",
    id: "language",
    label: "settings.language.label",
    icon: Globe,
    keywords: "dil language türkçe english",
  },
  {
    type: "action",
    id: "pro",
    label: "pro.title",
    icon: Sparkles,
    keywords: "reklam poster fotoğraf ad photo",
  },
  {
    type: "action",
    id: "support",
    label: "settings.support.title",
    icon: Heart,
    keywords: "bağış donate",
  },
  {
    type: "action",
    id: "guide",
    label: "guide.title",
    icon: BookOpen,
    keywords: "yardım rehber help guide",
  },
  {
    type: "action",
    id: "tutorials",
    label: "settings.tutorials",
    icon: CirclePlay,
    keywords: "youtube yardım video help",
  },
  {
    type: "action",
    id: "about",
    label: "settings.about",
    icon: Info,
    keywords: "sürüm lisans gizlilik teşekkür version license privacy credits",
  },
]

/** Where `?category=` links from before the categories were rearranged lead now. */
const OLD_CATEGORIES: Record<string, string> = {
  appearance: "/settings/appearance",
  bracket: "/settings/appearance",
  tournament: "/settings/tournament",
  simulation: "/settings/simulation",
  music: "/settings/sound",
  market: "/settings/data",
  data: "/settings/data",
  sampleData: "/market?tab=offline",
}
export const oldCategoryPath = (category: unknown) => OLD_CATEGORIES[String(category)]
