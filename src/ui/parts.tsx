import { useEffect, useState } from "react";
import { LANGS, tr } from "../i18n";
import { DAILY_REWARDS, redeemValue, type Lang, type SaveData, type Settings } from "../game/data";
import type { Gyro } from "../gyro";

export const fmt = (ms: number | null): string => {
  if (ms === null || !isFinite(ms) || ms <= 0) return "--:--.---";
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(Math.floor(ms % 1000)).padStart(3, "0")}`;
};

export function Star({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={on ? "star on" : "star"} aria-hidden="true">
      <path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" />
    </svg>
  );
}

/** Logo APEX : « A » de course penché, barre = route avec bandes centrales (source : public/icons/logo.svg) */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="apx-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1d2836" />
          <stop offset="1" stopColor="#090d14" />
        </linearGradient>
        <linearGradient id="apx-fa" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff8a1f" />
          <stop offset="0.55" stopColor="#ff3b2f" />
          <stop offset="1" stopColor="#d40812" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="112" fill="url(#apx-bg)" />
      <g opacity="0.05" fill="#ffffff" transform="rotate(-24 256 256)">
        <rect x="-80" y="52" width="672" height="14" />
        <rect x="-80" y="106" width="672" height="14" />
        <rect x="-80" y="160" width="672" height="14" />
      </g>
      <g transform="translate(256 268) skewX(-8) translate(-256 -268)">
        <path d="M256 96 L420 440 L326 440 L256 278 L186 440 L92 440 Z" fill="url(#apx-fa)" />
        <rect x="132" y="330" width="248" height="34" rx="8" fill="#0b0f16" stroke="#ffffff" strokeOpacity="0.16" strokeWidth="2" />
        <g fill="#f2f0e6">
          <rect x="150" y="342" width="34" height="10" rx="3" />
          <rect x="200" y="342" width="34" height="10" rx="3" />
          <rect x="250" y="342" width="34" height="10" rx="3" />
          <rect x="300" y="342" width="34" height="10" rx="3" />
        </g>
      </g>
      <g fill="#ffffff">
        <path d="M64 150 L128 132 L136 156 L72 174 Z" opacity="0.85" />
        <path d="M64 196 L112 182 L120 206 L72 220 Z" opacity="0.5" />
        <path d="M64 242 L96 233 L104 257 L72 266 Z" opacity="0.28" />
      </g>
    </svg>
  );
}

/** Coach du tutoriel : pilote-mentor avec casque ouvert, casque-micro et combinaison d'écurie */
export function Coach() {
  return (
    <svg viewBox="0 0 96 96" className="coach" aria-hidden="true">
      <defs>
        <linearGradient id="coach-suit" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a3547" />
          <stop offset="1" stopColor="#161d29" />
        </linearGradient>
        <linearGradient id="coach-helm" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6f4ee" />
          <stop offset="1" stopColor="#c9c5ba" />
        </linearGradient>
      </defs>
      <circle cx="48" cy="48" r="46" fill="#131a26" stroke="#ff2b33" strokeWidth="2.5" />
      <circle cx="48" cy="48" r="40" fill="#1a2331" opacity="0.7" />
      {/* épaules : combinaison d'écurie */}
      <path d="M14 92 C16 72 30 62 48 62 C66 62 80 72 82 92 Z" fill="url(#coach-suit)" />
      <path d="M40 62 L48 74 L56 62 Z" fill="#0d131d" />
      <rect x="30" y="78" width="36" height="3.5" rx="1.7" fill="#ff2b33" />
      <rect x="36" y="85" width="24" height="3" rx="1.5" fill="#4fc3ff" opacity="0.8" />
      <circle cx="69" cy="80" r="4.5" fill="#f2f0e6" opacity="0.9" />
      <path d="M66.5 80 L71.5 80 M69 77.5 L69 82.5" stroke="#ff2b33" strokeWidth="1.6" />
      {/* cou */}
      <rect x="42" y="52" width="12" height="12" rx="4" fill="#d9a678" />
      {/* tête */}
      <path d="M34 38 C34 27 40 21 48 21 C56 21 62 27 62 38 C62 47 57 54 48 54 C39 54 34 47 34 38 Z" fill="#f2c6a0" />
      {/* oreille + casque audio */}
      <rect x="27" y="37" width="10" height="14" rx="5" fill="#141a24" />
      <rect x="29" y="39" width="6" height="10" rx="3" fill="#ff2b33" opacity="0.85" />
      {/* arc du casque-micro par-dessus la tête */}
      <path d="M28 38 C30 20 66 20 68 38" stroke="#141a24" strokeWidth="4" fill="none" strokeLinecap="round" />
      {/* perche du micro */}
      <g className="coach-mic">
        <path d="M31 47 C33 57 40 61 47 60" stroke="#141a24" strokeWidth="3" fill="none" strokeLinecap="round" />
        <circle cx="48.5" cy="60" r="4" fill="#141a24" />
        <circle cx="48.5" cy="60" r="1.6" fill="#4fc3ff" />
      </g>
      {/* casque intégral relevé : coque + visière ouverte */}
      <path d="M32 34 C33 20 41 14 48 14 C55 14 63 20 64 34 L64 38 L32 38 Z" fill="url(#coach-helm)" stroke="#9a958a" strokeWidth="1.2" />
      <path d="M32 30 L64 30 L64 26 L32 26 Z" fill="#ff2b33" />
      <path d="M30 36 C30 44 34 48 40 48 L58 44 C62 43 64 40 64 36 Z" fill="#10151f" opacity="0.35" />
      {/* yeux sous la visière relevée */}
      <g className="coach-eyes">
        <ellipse cx="42" cy="40" rx="2.6" ry="3" fill="#20242c" />
        <ellipse cx="54" cy="40" rx="2.6" ry="3" fill="#20242c" />
        <circle cx="42.8" cy="39" r="0.9" fill="#f2f0e6" />
        <circle cx="54.8" cy="39" r="0.9" fill="#f2f0e6" />
      </g>
      <path d="M38 34.5 C40 33 44 33 46 34.5 M50 34.5 C52 33 56 33 58 34.5" stroke="#3a2c20" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      {/* sourire de mentor */}
      <path d="M43 49 C46 51.5 51 51.5 53.5 49" stroke="#b5714a" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      {/* reflet du drapeau à damier sur la coque */}
      <g transform="translate(50 17)" opacity="0.9">
        <rect x="0" y="0" width="4" height="4" fill="#14161a" />
        <rect x="4" y="0" width="4" height="4" fill="#f2f0e6" />
        <rect x="8" y="0" width="4" height="4" fill="#14161a" />
        <rect x="4" y="4" width="4" height="4" fill="#14161a" />
        <rect x="0" y="4" width="4" height="4" fill="#f2f0e6" />
        <rect x="8" y="4" width="4" height="4" fill="#f2f0e6" />
      </g>
    </svg>
  );
}

export function Hand() {
  return (
    <svg viewBox="0 0 48 56" className="hand" aria-hidden="true">
      <path d="M18 4c3 0 5 2 5 5v16l3-2c2-1 5 0 5 3l7-1c3 0 5 3 4 6l-3 14c-1 4-4 7-8 7H24c-3 0-6-2-8-5L6 33c-1-2 0-5 3-5 2 0 4 1 5 3V9c0-3 2-5 4-5z" fill="#f2f0e6" stroke="#0a0e14" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

/** Route devant : tracé en vue de dessus, la voiture est en bas */
export function RoadGlyph({ pts }: { pts: number[] }) {
  if (!pts.length) return null;
  const P: string[] = [];
  for (let i = 0; i + 1 < pts.length; i += 2) {
    const x = 50 + pts[i] * 0.9;
    const y = 58 - pts[i + 1] * 0.32;
    P.push(`${Math.max(4, Math.min(96, x)).toFixed(1)},${Math.max(4, y).toFixed(1)}`);
  }
  const d = P.join(" ");
  return (
    <svg viewBox="0 0 100 64" className="roadglyph" aria-hidden="true">
      <polyline points={d} className="rg-edge" />
      <polyline points={d} className="rg-line" />
      <path d="M50 62 L45 54 L55 54 Z" fill="#ff2b33" />
    </svg>
  );
}

const PASSING: [string, number, string, number][] = [
  ["#2f8cff", 0.15, "24%", 0.8], ["#f5b301", 0.5, "17%", 0.7], ["#2fae76", 0.85, "30%", 0.75], ["#d84bd8", 1.3, "21%", 0.65],
  ["#e10600", 1.7, "27%", 0.7], ["#f2f0e6", 2.15, "14%", 0.6], ["#ff7a1f", 2.6, "33%", 0.85], ["#25c4d4", 3.05, "20%", 0.65],
];
/** route animée + voitures de couleurs qui passent (ouverture et écran de chargement) */
export function PassingCars({ loop }: { loop?: boolean }) {
  return (
    <div className={`i2-scene${loop ? " loop" : ""}`} aria-hidden="true">
      <div className="i2-road"><i /><i /><i /><i /><i /></div>
      {PASSING.map(([c, d, b, du], k) => (
        <svg key={k} className="i2-car x" viewBox="0 0 220 56" style={{ bottom: b, animationDelay: `${d}s`, animationDuration: `${du}s`, filter: `drop-shadow(0 0 12px ${c})` }}>
          <path d="M4 40 L24 28 L60 24 L88 8 L150 8 L186 26 L214 32 L214 42 L4 42 Z" fill={c} /><path d="M92 11 L146 11 L170 26 L84 26 Z" fill="#0b0f16" />
          <circle cx="56" cy="43" r="11" fill="#0b0f16" /><circle cx="168" cy="43" r="11" fill="#0b0f16" />
        </svg>
      ))}
    </div>
  );
}

export function TurnSign({ dir, sharp }: { dir: number; sharp: boolean }) {
  return (
    <div className={`turn-sign ${sharp ? "sharp" : ""}`} style={{ transform: `rotate(45deg)` }}>
      <svg viewBox="0 0 24 24" style={{ transform: "rotate(-45deg)" }}>
        <path d={dir < 0 ? "M15 5 L7 12 L15 19" : "M9 5 L17 12 L9 19"} fill="none" stroke="#111" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

function Slider({ label, value, onChange, lang }: { label: string; value: number; onChange: (v: number) => void; lang: Lang }) {
  return (
    <div className="set-row">
      <button className={`mute ${value === 0 ? "off" : ""}`} onClick={() => onChange(value === 0 ? 0.8 : 0)} aria-label={tr(lang, label)}>
        {value === 0 ? "✕" : label === "music" ? "♫" : "♪"}
      </button>
      <span className="set-label">{tr(lang, label)}</span>
      <input type="range" min={0} max={1} step={0.05} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

function Range({ label, value, min, max, step, onChange, lang }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; lang: Lang }) {
  return (
    <div className="set-row">
      <span className="set-label">{tr(lang, label)}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-label={tr(lang, label)} />
      <b className="set-val">{Math.round(value * 100)} %</b>
    </div>
  );
}

function Seg<T extends string>({ value, opts, onChange }: { value: T; opts: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="seg">
      {opts.map((o) => (
        <button key={o.id} className={o.id === value ? "on" : ""} onClick={() => onChange(o.id)}>{o.label}</button>
      ))}
    </div>
  );
}

type SetTab = "general" | "controls" | "language" | "privacy";

function KeyCap({ k, kind, wide }: { k: string; kind?: string; wide?: boolean }) {
  return <span className={`kcap ${kind ?? ""} ${wide ? "wide" : ""}`}>{k}</span>;
}

export function CountUp({ value, ms = 900 }: { value: number; ms?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      setN(Math.round(value * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return <>{n.toLocaleString("fr-FR")}</>;
}

export function SettingsWindow(p: {
  save: SaveData;
  isTouch: boolean;
  gyro: Gyro;
  gyroTick: number;
  onSettings: (patch: Partial<Settings>) => void;
  onMode: (m: SaveData["touchMode"]) => void;
  onRedeem: (code: string) => string;
  onAskSensor: () => void;
  onErase: () => void;
  onReplayIntro: () => void;
  onClose: () => void;
}) {
  const { save } = p;
  const s = save.settings;
  const L = s.lang;
  const [tab, setTab] = useState<SetTab>("general");
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [confirmErase, setConfirmErase] = useState(false);
  const st = p.gyro.state;
  const level = Math.round((st.raw + 1) * 50);
  void p.gyroTick;
  const tabs: { id: SetTab; label: string }[] = [
    { id: "general", label: tr(L, "tabGeneral") },
    { id: "controls", label: tr(L, "tabControls") },
    { id: "language", label: tr(L, "tabLang") },
    { id: "privacy", label: tr(L, "tabPrivacy") },
  ];
  return (
    <div className="modal-back settings-back" onPointerDown={(e) => { if (e.target === e.currentTarget) p.onClose(); }}>
      <div className="win settings-win" role="dialog" aria-modal="true" aria-label={tr(L, "settings")}>
        <header className="win-head">
          <h2>{tr(L, "settings")}</h2>
          <button className="win-x" onClick={p.onClose} aria-label={tr(L, "close")}>×</button>
        </header>
        <nav className="set-tabs" role="tablist">
          {tabs.map((x) => (
            <button key={x.id} role="tab" aria-selected={tab === x.id} className={tab === x.id ? "on" : ""} onClick={() => setTab(x.id)}>{x.label}</button>
          ))}
        </nav>
        <div className="set-pane">
          {tab === "general" && (
            <div className="set-col">
              <div className="set-row"><span className="set-label">{tr(L, "introAnim")}</span><button className="cta-s" onClick={p.onReplayIntro}>▶ {tr(L, "introReplay")}</button></div>
              <Slider label="music" value={s.music} lang={L} onChange={(v) => p.onSettings({ music: v })} />
              <Slider label="sound" value={s.sound} lang={L} onChange={(v) => p.onSettings({ sound: v })} />
              <div className="set-row"><span className="set-label">{tr(L, "blur")}</span>
                <Seg value={s.blur ? "on" : "off"} opts={[{ id: "on", label: tr(L, "on") }, { id: "off", label: tr(L, "off") }]} onChange={(v) => p.onSettings({ blur: v === "on" })} /></div>
              <div className="set-row"><span className="set-label">{tr(L, "hudCompact")}</span>
                <Seg value={s.hudCompact ? "on" : "off"} opts={[{ id: "on", label: tr(L, "on") }, { id: "off", label: tr(L, "off") }]} onChange={(v) => p.onSettings({ hudCompact: v === "on" })} /></div>
              <div className="set-row"><span className="set-label">{tr(L, "colorSafe")}</span>
                <Seg value={s.colorSafe ? "on" : "off"} opts={[{ id: "on", label: tr(L, "on") }, { id: "off", label: tr(L, "off") }]} onChange={(v) => p.onSettings({ colorSafe: v === "on" })} /></div>
              <div className="set-row"><span className="set-label">{tr(L, "camera")}</span>
                <Seg value={s.camera} opts={[{ id: "behind", label: tr(L, "camBehind") }, { id: "up", label: tr(L, "camUp") }]} onChange={(v) => p.onSettings({ camera: v })} /></div>
              <div className="set-row"><span className="set-label">{tr(L, "quality")}</span>
                <Seg value={s.quality} opts={[{ id: "medium", label: tr(L, "qMed") }, { id: "high", label: tr(L, "qHigh") }]} onChange={(v) => p.onSettings({ quality: v })} /></div>
              <div className="redeem">
                <small>{tr(L, "redeem")}</small>
                <div className="redeem-row">
                  <input value={code} placeholder={tr(L, "redeemPh")} maxLength={20} autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-label={tr(L, "redeem")} onChange={(e) => setCode(e.target.value)} />
                  <button className="cta-s" onClick={() => { setMsg(p.onRedeem(code)); setCode(""); }}>{tr(L, "redeemGo")}</button>
                </div>
                {msg && <em role="status">{msg}</em>}
              </div>
              <div className="ver">{tr(L, "version")} {__APP_VERSION__}</div>
            </div>
          )}
          {tab === "controls" && (
            <div className="set-col">
              <div className="set-row"><span className="set-label">{tr(L, "operate")}</span>
                <Seg value={save.touchMode} opts={[
                  { id: "buttons", label: tr(L, "opButton") }, { id: "auto", label: tr(L, "opAuto") },
                  ...(p.isTouch ? [{ id: "gyro" as const, label: tr(L, "opTilt") }] : []),
                ]} onChange={p.onMode} /></div>
              {p.isTouch && (
                <div className="set-row"><span className="set-label">{tr(L, "leftHanded")}</span>
                  <Seg value={s.leftHanded ? "on" : "off"} opts={[{ id: "on", label: tr(L, "on") }, { id: "off", label: tr(L, "off") }]} onChange={(v) => p.onSettings({ leftHanded: v === "on" })} /></div>
              )}
              {p.isTouch && save.touchMode === "gyro" && (
                <Range label="tiltSens" value={s.tiltSens} min={0.2} max={1.6} step={0.05} lang={L} onChange={(v) => p.onSettings({ tiltSens: v })} />
              )}
              {p.isTouch && save.touchMode === "gyro" && (
                <div className="gyro-test">
                  <b>{tr(L, "gyroTest")}</b>
                  <div className="gyro-gauge"><i style={{ left: `${level}%` }} /><u /></div>
                  <small>{st.seen ? `${tr(L, "gyroOk")} (${st.source})` : tr(L, "gyroNone")}</small>
                  <div className="gyro-btns">
                    <button onClick={p.onAskSensor}>{tr(L, "gyroAsk")}</button>
                    <button onClick={() => { p.gyro.setInvert(!p.gyro.invert); p.onAskSensor(); }}>⇄ {p.gyro.invert ? "−" : "+"}</button>
                  </div>
                </div>
              )}
              <div className="kb" aria-label={tr(L, "kbTitle")}>
                <b className="kb-title">{tr(L, "kbTitle")}</b>
                <div className="kb-rows">
                  <div className="kb-row"><KeyCap k="Esc" kind="sys" /><span className="kb-gap" /><KeyCap k="R" kind="sys" /></div>
                  <div className="kb-row"><KeyCap k="W / Z / ↑" kind="gas" wide /></div>
                  <div className="kb-row"><KeyCap k="A / Q / ←" kind="steer" wide /><KeyCap k="S / ↓" kind="brake" wide /><KeyCap k="D / →" kind="steer" wide /></div>
                  <div className="kb-row"><KeyCap k="Shift / N" kind="nitro" wide /><KeyCap k={tr(L, "kSpace")} kind="hand" wide /></div>
                </div>
                <ul className="kb-legend">
                  <li><i className="gas" />{tr(L, "kGas")}</li>
                  <li><i className="brake" />{tr(L, "kBrake")}</li>
                  <li><i className="steer" />{tr(L, "kSteer")}</li>
                  <li><i className="nitro" />{tr(L, "nitro")}</li>
                  <li><i className="hand" />{tr(L, "kHand")}</li>
                  <li><i className="sys" />Esc : {tr(L, "pause")} · R : {tr(L, "kRespawn")}</li>
                </ul>
              </div>
            </div>
          )}
          {tab === "language" && (
            <div className="lang-grid" role="listbox" aria-label={tr(L, "language")}>
              {LANGS.map((l) => (
                <button key={l.id} role="option" aria-selected={l.id === L} className={l.id === L ? "on" : ""} onClick={() => p.onSettings({ lang: l.id })}>
                  <span>{l.label}</span>{l.id === L && <b>✓</b>}
                </button>
              ))}
            </div>
          )}
          {tab === "privacy" && (
            <div className="set-col privacy">
              <h3>{tr(L, "privTitle")}</h3>
              <ul>
                <li>{tr(L, "priv1")}</li>
                <li>{tr(L, "priv2")}</li>
                <li>{tr(L, "priv3")}</li>
                <li>{tr(L, "priv4")}</li>
                <li>{tr(L, "priv5")}</li>
              </ul>
              <small className="legal">{tr(L, "legalLine")}</small>
              {!confirmErase ? (
                <button className="cta-s danger" onClick={() => setConfirmErase(true)}>{tr(L, "eraseData")}</button>
              ) : (
                <div className="erase-confirm" role="alertdialog">
                  <span>{tr(L, "eraseConfirm")}</span>
                  <button className="cta-s danger" onClick={p.onErase}>{tr(L, "eraseYes")}</button>
                  <button className="cta-s" onClick={() => setConfirmErase(false)}>{tr(L, "close")}</button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function DailyWindow(p: { lang: Lang; day: number; claimable: boolean; onClaim: () => void; onClose: () => void }) {
  const L = p.lang;
  return (
    <div className="modal-back" onPointerDown={(e) => { if (e.target === e.currentTarget) p.onClose(); }}>
      <div className="win daily-win" role="dialog" aria-modal="true">
        <header className="win-head">
          <h2>{tr(L, "daily")}</h2>
          <button className="win-x" onClick={p.onClose} aria-label={tr(L, "close")}>×</button>
        </header>
        <div className="daily-grid">
          {DAILY_REWARDS.map((r, i) => {
            const done = i < p.day || (!p.claimable && i === p.day);
            const cur = p.claimable && i === p.day;
            return (
              <div key={i} className={`daily-tile ${done ? "done" : ""} ${cur ? "cur" : ""} ${i === 6 ? "big" : ""}`}>
                <small>{tr(L, "day")} {i + 1}</small>
                <b>₵</b>
                <strong>{r.toLocaleString("fr-FR")}</strong>
                {done && <em>✓</em>}
              </div>
            );
          })}
        </div>
        <div className="daily-foot">
          {p.claimable ? (
            <button className="cta" onClick={p.onClaim}>{tr(L, "claim")}</button>
          ) : (
            <span>{tr(L, "comeBack")}</span>
          )}
        </div>
      </div>
    </div>
  );
}

export const codeValue = (c: string): number | undefined => redeemValue(c);
