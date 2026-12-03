/* APEX Track Day — catalogue voitures, circuits, niveaux & sauvegarde */

export type BodyStyle = "coupe65" | "gt" | "proto" | "openwheel" | "drift80" | "jdm";

export interface CarDef {
  id: string;
  name: string;
  style: BodyStyle;
  price: number;
  unlockLevel: number;
  topSpeed: number; // m/s
  accel: number; // facteur
  grip: number; // facteur latAccel
  paint: number;
  paintCss: string;
  stripe: number | null;
  number: string;
  desc: string;
}

export const CARS: CarDef[] = [
  {
    id: "gt65", name: "APEX GT-65", style: "coupe65", price: 0, unlockLevel: 1,
    topSpeed: 74, accel: 1, grip: 1,
    paint: 0x1b1c1f, paintCss: "#1b1c1f", stripe: 0xd8a01d, number: "65",
    desc: "La classique. Coupleuse, saine, pardonne beaucoup.",
  },
  {
    id: "veloce", name: "VELOCE S2", style: "gt", price: 1250, unlockLevel: 6,
    topSpeed: 78, accel: 1.06, grip: 1.05,
    paint: 0xb01218, paintCss: "#d4262c", stripe: 0xf2f0e6, number: "22",
    desc: "GT moderne, châssis affûté, freins mordants.",
  },
  {
    id: "takumi", name: "TAKUMI T86", style: "drift80", price: 2000, unlockLevel: 8,
    topSpeed: 76, accel: 1.04, grip: 1.1,
    paint: 0xf1efe8, paintCss: "#f1efe8", stripe: 0x141a3a, number: "86",
    desc: "Coupé compact des années 80, bicolore. Légère, joueuse, faite pour glisser.",
  },
  {
    id: "kaiju", name: "KAIJU R", style: "coupe65", price: 3000, unlockLevel: 11,
    topSpeed: 80, accel: 1.1, grip: 1.04,
    paint: 0xe8e6dd, paintCss: "#e8e6dd", stripe: 0xd4262c, number: "08",
    desc: "Pony car préparée façon JDM. Vive en sortie de virage.",
  },
  {
    id: "sakura", name: "SAKURA RX", style: "jdm", price: 4500, unlockLevel: 13,
    topSpeed: 82, accel: 1.12, grip: 1.08,
    paint: 0xc4121a, paintCss: "#d4161e", stripe: 0x14171c, number: "07",
    desc: "Coupé sport japonais rouge, phares escamotables. Rapide et très vive.",
  },
  {
    id: "lmx", name: "PROTO LMX", style: "proto", price: 6000, unlockLevel: 16,
    topSpeed: 84, accel: 1.16, grip: 1.12,
    paint: 0x9aa6b4, paintCss: "#9aa6b4", stripe: 0x1f4fd8, number: "16",
    desc: "Prototype d'endurance. Appui énorme, vitesse de pointe haute.",
  },
  {
    id: "f78", name: "MONOPLACE F-78", style: "openwheel", price: 10000, unlockLevel: 21,
    topSpeed: 86, accel: 1.22, grip: 1.2,
    paint: 0xf2c230, paintCss: "#f2c230", stripe: 0x111318, number: "78",
    desc: "Roues découvertes, zéro inertie. Exige une conduite propre.",
  },
  {
    id: "m427", name: "MUSCLE 427", style: "coupe65", price: 15000, unlockLevel: 26,
    topSpeed: 82, accel: 1.28, grip: 0.98,
    paint: 0x1f4fd8, paintCss: "#2f63ff", stripe: 0xf2f0e6, number: "42",
    desc: "V8 atmosphérique brutal. Glisse si vous la brusquez.",
  },
  {
    id: "v10", name: "HYPER V10", style: "gt", price: 22500, unlockLevel: 31,
    topSpeed: 90, accel: 1.3, grip: 1.18,
    paint: 0x101418, paintCss: "#101418", stripe: 0x2fae76, number: "10",
    desc: "Supercar hurlante. Le haut du panier, presque.",
  },
  {
    id: "or65", name: "LÉGENDE 65 OR", style: "coupe65", price: 32500, unlockLevel: 36,
    topSpeed: 92, accel: 1.34, grip: 1.24,
    paint: 0x141416, paintCss: "#141416", stripe: 0xffc02e, number: "65",
    desc: "La GT-65 ultime. Carbone, or, et rien d'autre.",
  },
];

/* ------------------------------ circuits ------------------------------ */

export interface Theme {
  fog: number;
  zenith: number;
  mid: number;
  horizon: number;
  sun: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  label: string;
}

export type Env = "city" | "coast" | "mountain" | "desert" | "forest";

export interface TrackDef {
  id: string;
  name: string;
  style: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  pts: [number, number][];
  scale: number; // facteur de taille du circuit
  theme: Theme;
  env: Env;
  radars: { at: number; limit: number }[]; // at = fraction du tour
}

const DUSK: Theme = {
  fog: 0x7d4f38, zenith: 0x182742, mid: 0x8a4f42, horizon: 0xe0834c,
  sun: 0xffc07a, sunIntensity: 2.6, hemiSky: 0x7587a8, hemiGround: 0x3c4a2c, label: "CRÉPUSCULE",
};
const GOLDEN: Theme = {
  fog: 0xb08048, zenith: 0x2c3a58, mid: 0xc08a4a, horizon: 0xf2c070,
  sun: 0xffd894, sunIntensity: 3.0, hemiSky: 0x8a97b4, hemiGround: 0x4a5230, label: "HEURE DORÉE",
};
const OVERCAST: Theme = {
  fog: 0x8a949a, zenith: 0x4a5560, mid: 0x7d8890, horizon: 0xaab4b8,
  sun: 0xdfe6ea, sunIntensity: 1.5, hemiSky: 0x9aa4ae, hemiGround: 0x3c4a2c, label: "COUVERT",
};
const BLUEHOUR: Theme = {
  fog: 0x2c3a58, zenith: 0x0c1428, mid: 0x26365c, horizon: 0x4a5c8a,
  sun: 0x9ab4e8, sunIntensity: 1.1, hemiSky: 0x4a5c8a, hemiGround: 0x2a3424, label: "HEURE BLEUE",
};
const DAWN: Theme = {
  fog: 0x9a6a6a, zenith: 0x2a2c4a, mid: 0xa06878, horizon: 0xe8a488,
  sun: 0xffb894, sunIntensity: 2.2, hemiSky: 0x8a8aa8, hemiGround: 0x3c4a2c, label: "AURORE",
};

export const TRACKS: TrackDef[] = [
  {
    id: "club", name: "CLUB CIRCUIT", style: "CLASSIQUE", difficulty: 1, theme: DUSK, env: "city", scale: 1.65,
    pts: [
      [-150, -70], [-30, -74], [70, -70], [135, -58], [170, -18], [160, 30],
      [118, 52], [78, 40], [58, 78], [96, 108], [84, 142], [40, 150],
      [8, 128], [-40, 146], [-96, 152], [-150, 140], [-182, 104], [-160, 62],
      [-184, 22], [-186, -28], [-170, -58],
    ],
    radars: [{ at: 0.62, limit: 140 }],
  },
  {
    id: "lac", name: "LAC NOIR", style: "TECHNIQUE", difficulty: 2, theme: OVERCAST, env: "coast", scale: 1.75,
    pts: [
      [-160, -60], [-40, -80], [60, -66], [120, -80], [172, -46], [150, 6],
      [96, 10], [70, 52], [120, 84], [104, 132], [44, 140], [10, 106],
      [-36, 140], [-110, 148], [-168, 116], [-150, 66], [-188, 30], [-176, -16],
    ],
    radars: [{ at: 0.3, limit: 130 }, { at: 0.78, limit: 120 }],
  },
  {
    id: "plateau", name: "PLATEAU", style: "RAPIDE", difficulty: 2, theme: GOLDEN, env: "mountain", scale: 1.85,
    pts: [
      [-180, -80], [0, -88], [150, -78], [190, -20], [168, 40], [60, 52],
      [20, 90], [60, 132], [0, 158], [-90, 140], [-140, 158], [-190, 120],
      [-160, 60], [-196, 0],
    ],
    radars: [{ at: 0.12, limit: 170 }],
  },
  {
    id: "epingle", name: "L'ÉPINGLE", style: "SINUEUX", difficulty: 3, theme: BLUEHOUR, env: "city", scale: 1.65,
    pts: [
      [-150, -76], [-20, -70], [80, -82], [150, -56], [140, -4], [86, 8],
      [120, 48], [92, 96], [30, 78], [-6, 118], [40, 150], [-30, 158],
      [-96, 130], [-70, 88], [-130, 80], [-112, 34], [-176, 22], [-186, -34],
    ],
    radars: [{ at: 0.5, limit: 110 }],
  },
  {
    id: "delta", name: "DELTA", style: "CHICANES", difficulty: 3, theme: DAWN, env: "desert", scale: 1.75,
    pts: [
      [-170, -70], [-60, -84], [40, -66], [140, -84], [186, -30], [150, 22],
      [90, 4], [60, 44], [110, 78], [70, 122], [10, 96], [-40, 132],
      [-110, 110], [-90, 62], [-150, 52], [-186, 0], [-160, -34],
    ],
    radars: [{ at: 0.42, limit: 120 }, { at: 0.86, limit: 130 }],
  },
  {
    id: "serpent", name: "LE SERPENT", style: "ENCHAÎNEMENTS", difficulty: 4, theme: DUSK, env: "forest", scale: 1.75,
    pts: [
      [-160, -70], [-50, -84], [30, -60], [110, -84], [178, -52], [158, 4],
      [100, 22], [128, 66], [78, 98], [112, 138], [50, 156], [0, 120],
      [-56, 152], [-120, 128], [-100, 84], [-160, 86], [-150, 40], [-190, 4],
      [-162, -30],
    ],
    radars: [{ at: 0.68, limit: 115 }],
  },
  {
    id: "arene", name: "L'ARÈNE", style: "STADE", difficulty: 4, theme: BLUEHOUR, env: "city", scale: 1.55,
    pts: [
      [-140, -80], [0, -64], [140, -80], [180, -20], [130, 20], [176, 60],
      [140, 116], [70, 90], [40, 140], [-30, 150], [-60, 100], [-130, 128],
      [-176, 78], [-130, 40], [-184, 0], [-150, -40],
    ],
    radars: [{ at: 0.24, limit: 125 }, { at: 0.72, limit: 125 }],
  },
  {
    id: "sud", name: "GRAND SUD", style: "VITESSE", difficulty: 5, theme: GOLDEN, env: "coast", scale: 1.95,
    pts: [
      [-190, -60], [-20, -90], [120, -70], [196, -30], [170, 40], [90, 30],
      [70, 80], [130, 110], [80, 152], [-10, 130], [-70, 158], [-150, 140],
      [-196, 90], [-150, 40], [-198, -6],
    ],
    radars: [{ at: 0.08, limit: 180 }, { at: 0.55, limit: 130 }],
  },
];

/* ------------------------------ niveaux ------------------------------ */

export const TOTAL_LEVELS = 40;

export interface LevelDef {
  index: number; // 0-based
  track: TrackDef;
  laps: number;
  aiSkill: number;
  aiSpeed: number;
}

export function levelDef(i: number): LevelDef {
  const track = TRACKS[i % TRACKS.length];
  const t = i / (TOTAL_LEVELS - 1);
  const aiSkill = Math.min(0.995, 0.86 + t * 0.15);
  const aiSpeed = 62 + t * 16;
  const laps = i < 5 ? 1 : i < 20 ? 2 : 3;
  return {
    index: i,
    track,
    laps,
    aiSkill,
    aiSpeed,
  };
}

export interface RivalDef {
  name: string;
  css: string;
  color: number;
  mult: number; // vitesse relative au joueur
}

export const RIVALS: RivalDef[] = [
  { name: "M. VERNAY", css: "#f0ede2", color: 0xf0ede2, mult: 1.12 },
  { name: "L. COSTA", css: "#ffb020", color: 0xffb020, mult: 1.08 },
  { name: "K. ITO", css: "#2fae76", color: 0x2fae76, mult: 1.05 },
  { name: "S. DUBOIS", css: "#4a9fe8", color: 0x4a9fe8, mult: 1.02 },
  { name: "R. TANAKA", css: "#ff7a2f", color: 0xff7a2f, mult: 0.99 },
  { name: "A. MORETTI", css: "#e04a8a", color: 0xe04a8a, mult: 0.97 },
  { name: "J. KOWALSKI", css: "#38d0c0", color: 0x38d0c0, mult: 0.95 },
];

export const RIVAL_STYLES = ["coupe65", "drift80", "gt", "jdm", "proto", "drift80", "jdm"] as const;

export const RIVAL_NAMES = RIVALS.map((r) => r.name);
export const RIVAL_CSS = RIVALS.map((r) => r.css);
export const PILOTS = RIVALS.length + 1;

/* ------------------------------ réglages de l'IA ------------------------------
 * L'IA est calée sur LA VOITURE DU JOUEUR (même vitesse de pointe, même accélération) puis
 * progresse du niveau 1 au niveau 40. Tous les curseurs sont ici : (valeur niveau 1 -> niveau 40).
 *  - pace*          : fraction de la vitesse du joueur (0.90 = 10 % moins vite au niveau 1)
 *  - cornerGrip*    : vitesse en virage (m/s²) ; plus c'est haut, plus l'IA freine tard
 *  - assist*        : ajustement dynamique face au joueur (rattrape/lève le pied, max ±assist)
 *  - duelExtraAssist: bonus du rival n°1 (M. VERNAY), qui se bat avec le joueur
 *  - rivalSpread    : écart de rythme entre rivaux (0 = tous identiques, 1 = écart d'origine)
 * Mesuré en simulation (pilote auto) : écart joueur/rivaux ≈ 5 % au niveau 1, ≈ 1 % au niveau 20,
 * ≈ 0 % au niveau 30-40. */
export const AI_TUNING = {
  paceStart: 0.9,
  paceEnd: 1.0,
  cornerGripStart: 24,
  cornerGripEnd: 50,
  assistStart: 0.057,
  assistEnd: 0.012,
  duelExtraAssist: 0.02,
  rivalSpread: 0.35,
} as const;

/* ------------------------------ économie ------------------------------ */

export function starsForPosition(pos: number): number {
  return pos === 1 ? 3 : pos === 2 ? 2 : pos === 3 ? 1 : 0;
}

export function payoutFor(pos: number, level: number): number {
  // revenus calibrés pour que chaque voiture soit accessible vers son niveau
  // de déblocage, avec un peu de rejouabilité (réparations et radars comprises)
  return pos === 1 ? 300 + level * 30 :
    pos === 2 ? 190 + level * 19 :
    pos === 3 ? 120 + level * 12 :
    50 + level * 4;
}

export const RADAR_FINE = 150;

/* ------------------------------ sauvegarde ------------------------------ */

export type TouchMode = "buttons" | "auto" | "gyro";
export type Lang = "fr" | "en" | "es" | "pt";

export interface Settings {
  music: number; // 0..1
  sound: number; // 0..1
  blur: boolean;
  camera: "behind" | "up";
  quality: "medium" | "high";
  lang: Lang;
}

export interface SaveData {
  credits: number;
  stars: number[]; // par niveau, 0..3
  bestPos: number[]; // 0 = non terminé
  unlocked: number; // nombre de niveaux débloqués (1..40)
  owned: string[];
  selected: string;
  touchMode: TouchMode;
  tutorialDone: boolean;
  damage: Record<string, number>; // état 0..100 par voiture
  settings: Settings;
  daily: { last: string; streak: number }; // dernier jour réclamé (AAAA-MM-JJ) et série en cours
  redeemed: string[];
  bestMs: number[]; // meilleur temps total par niveau (0 = aucun)
}

export function repairCost(damage: number): number {
  return Math.round(damage * 8);
}

const KEY = "apex-trackday-save-v2";

export function defaultSave(): SaveData {
  return {
    credits: 0,
    stars: Array(TOTAL_LEVELS).fill(0),
    bestPos: Array(TOTAL_LEVELS).fill(0),
    unlocked: 1,
    owned: ["gt65"],
    selected: "gt65",
    touchMode: "gyro",
    tutorialDone: false,
    damage: {},
    settings: { music: 0.8, sound: 0.9, blur: true, camera: "behind", quality: "high", lang: "fr" },
    daily: { last: "", streak: 0 },
    redeemed: [],
    bestMs: Array(TOTAL_LEVELS).fill(0),
  };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultSave();
    const d = JSON.parse(raw) as Partial<SaveData>;
    const base = defaultSave();
    const tm = d.touchMode;
    return {
      credits: typeof d.credits === "number" ? d.credits : 0,
      stars: Array.isArray(d.stars) && d.stars.length === TOTAL_LEVELS ? d.stars : base.stars,
      bestPos: Array.isArray(d.bestPos) && d.bestPos.length === TOTAL_LEVELS ? d.bestPos : base.bestPos,
      unlocked: typeof d.unlocked === "number" ? Math.min(TOTAL_LEVELS, Math.max(1, d.unlocked)) : 1,
      owned: Array.isArray(d.owned) && d.owned.length ? d.owned : ["gt65"],
      selected: typeof d.selected === "string" ? d.selected : "gt65",
      touchMode: tm === "gyro" || tm === "auto" ? tm : tm === "buttons" || (tm as unknown as string) === "stick" ? "buttons" : base.touchMode,
      tutorialDone: (d as { tutorialV2?: boolean }).tutorialV2 === true, /* le nouveau tutoriel se rejoue une fois */
      damage: d.damage && typeof d.damage === "object" ? (d.damage as Record<string, number>) : {},
      settings: { ...base.settings, ...(d.settings ?? {}) },
      daily: d.daily && typeof d.daily.last === "string" ? { last: d.daily.last, streak: Number(d.daily.streak) || 0 } : base.daily,
      redeemed: Array.isArray(d.redeemed) ? d.redeemed.filter((x) => typeof x === "string") : [],
      bestMs: Array.isArray(d.bestMs) && d.bestMs.length === TOTAL_LEVELS ? d.bestMs : base.bestMs,
    };
  } catch {
    return defaultSave();
  }
}

export function persistSave(s: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...s, tutorialV2: s.tutorialDone }));
  } catch {
    /* stockage indisponible : on continue en mémoire */
  }
}

export function carById(id: string): CarDef {
  return CARS.find((c) => c.id === id) ?? CARS[0];
}


/* ------------------------------ séries de carrière ------------------------------ */

export interface SeriesDef {
  id: string;
  from: number; // premier niveau (0-based)
  to: number; // dernier niveau inclus
  stars: number; // étoiles requises pour entrer
}

export const SERIES: SeriesDef[] = [
  { id: "amateur", from: 0, to: 7, stars: 0 },
  { id: "urban", from: 8, to: 15, stars: 10 },
  { id: "club", from: 16, to: 23, stars: 24 },
  { id: "champ", from: 24, to: 31, stars: 42 },
  { id: "master", from: 32, to: 39, stars: 62 },
];

export function seriesOfLevel(level: number): number {
  return Math.max(0, SERIES.findIndex((s) => level >= s.from && level <= s.to));
}

export function seriesOpen(si: number, totalStars: number, unlocked: number): boolean {
  const s = SERIES[si];
  return totalStars >= s.stars && unlocked > s.from;
}

/* ------------------------------ classes de voitures (D C B A S) ------------------------------ */

export const CLASS_LETTERS = ["D", "C", "B", "A", "S"] as const;

export function carScore(c: CarDef): number {
  return Math.round((c.topSpeed - 60) * 6 + (c.accel - 0.9) * 220 + (c.grip - 0.9) * 260);
}

export function carClass(c: CarDef): number {
  const sc = CARS.map(carScore);
  const lo = Math.min(...sc);
  const hi = Math.max(...sc);
  return Math.min(4, Math.floor(((carScore(c) - lo) / (hi - lo + 1e-6)) * 5));
}

/* récompenses affichées avant la course */
export function rewardFor(pos: 1 | 2 | 3, level: number): number {
  return payoutFor(pos, level) + starsForPosition(pos) * 40;
}

export const DAILY_REWARDS = [300, 500, 800, 1200, 1800, 2500, 5000];

export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function dailyState(daily: { last: string; streak: number }): { claimable: boolean; day: number; streak: number } {
  const today = todayKey();
  if (daily.last === today) return { claimable: false, day: Math.max(0, daily.streak - 1) % 7, streak: daily.streak };
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yk = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, "0")}-${String(y.getDate()).padStart(2, "0")}`;
  const streak = daily.last === yk ? daily.streak : 0;
  return { claimable: true, day: streak % 7, streak };
}

export const REDEEM_CODES: Record<string, number> = { APEX2026: 2000, DRIFT: 1000, TAKUMI: 1500, SAKURA: 1500 };
