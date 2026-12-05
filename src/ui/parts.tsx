import { useState } from "react";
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

/** Coach du tutoriel : personnage original (casque + visière) */
export function Coach() {
  return (
    <svg viewBox="0 0 80 80" className="coach" aria-hidden="true">
      <circle cx="40" cy="40" r="38" fill="#18202c" stroke="#ff2b33" strokeWidth="2" />
      <path d="M16 46 C16 24 28 14 42 14 C58 14 66 26 64 46 Z" fill="#e10600" />
      <path d="M22 44 C22 32 30 24 42 24 C54 24 60 32 58 44 Z" fill="#0d1117" />
      <path d="M26 40 C28 33 34 29 42 29 C50 29 55 33 56 40 Z" fill="#4fc3ff" opacity="0.85" />
      <path d="M30 56 C34 66 46 66 50 56 L50 62 C46 72 34 72 30 62 Z" fill="#f2c6a0" />
      <rect x="16" y="44" width="48" height="6" rx="3" fill="#ff2b33" />
      <path d="M36 14 L44 14 L42 24 L38 24 Z" fill="#f2f0e6" />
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

const PASSING: [string, number, string, number][] = [["#2f8cff", 0.15, "24%", 0.8], ["#f5b301", 0.5, "17%", 0.7], ["#2fae76", 0.85, "30%", 0.75], ["#d84bd8", 1.3, "21%", 0.65], ["#e10600", 1.7, "27%", 0.7]];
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
