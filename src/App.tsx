import { useEffect, useRef, useState } from "react";
import { installData, isDataInstalled } from "./offline";
import {
  createGame,
  type FrameData,
  type ResultsData,
} from "./game/engine";
import {
  CARS,
  TRACKS,
  TOTAL_LEVELS,
  PILOTS,
  levelDef,
  carById,
  loadSave,
  persistSave,
  payoutFor,
  starsForPosition,
  repairCost,
  RADAR_FINE,
  type SaveData,
} from "./game/data";

/** Événement Chrome/Edge/Android permettant d'installer la PWA depuis le jeu */
interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type Phase = "loading" | "intro" | "garage" | "guide" | "countdown" | "race" | "paused" | "finished";

const INTRO_MS = 10500; /* durée minimale de l'animation d'entrée */

const DOT_COLORS = [
  "#f0ede2", "#ffb020", "#2fae76", "#4a9fe8", "#ff7a2f", "#e04a8a", "#38d0c0", "#ff2b33",
];

const TUT_STEPS: { keys: string[]; title: string; text: string }[] = [
  { keys: ["W", "S"], title: "GAZ & FREIN", text: "W pour accélérer, S pour freiner et enclencher la marche arrière une fois arrêté." },
  { keys: ["A", "D"], title: "DIRECTION", text: "A et D pour tourner. Sur mobile : boutons, stick ou inclinaison de l'appareil, au choix." },
  { keys: ["ESPACE", "MAJ"], title: "FREIN À MAIN & NITRO", text: "ESPACE fait glisser l'arrière dans les épingles. MAJ déclenche le nitro — la réserve se recharge lentement." },
  { keys: ["R", "ESC", "+", "-", "M"], title: "CONFORT", text: "R vous remet sur la piste si vous êtes coincé. ESC met en pause. + et - règlent le volume, M coupe la musique. Les radars flashent au-dessus de la limite !" },
];

const TIPS = [
  "Freinez en ligne droite, jamais en plein virage.",
  "Les vibreurs rouges aident à couper les cordes.",
  "Un flash radar coûte 150 ₵ — levez le pied.",
  "Le frein à main place la voiture dans les épingles.",
  "Aspirez la voiture devant vous avant de doubler.",
  "Coincé ou à l'envers ? Appuyez sur R pour revenir sur la piste.",
];

function fmt(ms: number | null): string {
  if (ms === null || !isFinite(ms)) return "--:--.---";
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const mm = Math.floor(ms % 1000);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(mm).padStart(3, "0")}`;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0.06, v));

function Star({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={on ? "star on" : "star"} aria-hidden="true">
      <path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" />
    </svg>
  );
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<{ [k: string]: unknown } | null>(null);

  const speedRef = useRef<HTMLElement | null>(null);
  const timerRef = useRef<HTMLElement | null>(null);
  const bestRef = useRef<HTMLElement | null>(null);
  const rpmBarRef = useRef<HTMLElement | null>(null);
  const rpmValRef = useRef<HTMLElement | null>(null);
  const nitroBarRef = useRef<HTMLElement | null>(null);
  const dmgBarRef = useRef<HTMLElement | null>(null);
  const gearRef = useRef<HTMLElement | null>(null);
  const lapRef = useRef<HTMLElement | null>(null);
  const posRef = useRef<HTMLElement | null>(null);
  const vignetteRef = useRef<HTMLDivElement | null>(null);
  const mapDotsRef = useRef<(SVGCircleElement | null)[]>([]);
  const cdTimerRef = useRef<number | null>(null);
  const loadedLevelRef = useRef<number>(-1);
  const loadedKeyRef = useRef("");

  const [phase, setPhase] = useState<Phase>("loading");
  const prePauseRef = useRef<Phase>("race");
  const [session, setSession] = useState("INITIALISATION");
  const [countdown, setCountdown] = useState<number | null>(null);
  const [goFlash, setGoFlash] = useState(0);
  const [results, setResults] = useState<ResultsData | null>(null);
  const [wrongWay, setWrongWay] = useState(false);
  const [toast, setToast] = useState<{ label: string; time: string } | null>(null);
  const [radar, setRadar] = useState<{ speed: number; limit: number } | null>(null);
  const [inRadar, setInRadar] = useState<number | null>(null);
  const [soundOn, setSoundOn] = useState(true);
  const [mapPath, setMapPath] = useState("");
  const [installEvt, setInstallEvt] = useState<InstallPromptEvent | null>(null);

  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [level, setLevel] = useState(() => Math.min(loadSave().unlocked - 1, TOTAL_LEVELS - 1));
  const [volToast, setVolToast] = useState<string | null>(null);
  const volumeRef = useRef(1);
  const [tiltOn, setTiltOn] = useState(false);
  const [gyroDead, setGyroDead] = useState(false);
  const gyroSeenRef = useRef(false);
  const gyroRawRef = useRef(0);
  const gyroBaseRef = useRef(0);
  const gyroSmoothRef = useRef(0);
  const calibrateGyro = () => { gyroBaseRef.current = gyroRawRef.current; gyroSmoothRef.current = 0; };
  const askMotionPermission = () => {
    const DME = (typeof DeviceMotionEvent !== "undefined" ? DeviceMotionEvent : undefined) as unknown as { requestPermission?: () => Promise<string> } | undefined;
    if (DME && typeof DME.requestPermission === "function") DME.requestPermission().catch(() => undefined);
  };
  const [tutStep, setTutStep] = useState<number | null>(null);
  const stickRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<Phase>("loading");
  const [isTouch] = useState(
    () => typeof window !== "undefined" && ("ontouchstart" in window || navigator.maxTouchPoints > 0)
  );
  const [load, setLoad] = useState<{ label: string; cinematic: boolean } | null>(null);
  const [musicOn, setMusicOn] = useState(true);
  const loaderBarRef = useRef<HTMLElement | null>(null);
  const loaderCarRef = useRef<HTMLElement | null>(null);
  const loaderPctRef = useRef<HTMLElement | null>(null);
  const firstReadyRef = useRef(true);
  const pendingLabelRef = useRef("CLUB CIRCUIT");

  const loaderStageRef = useRef<HTMLElement | null>(null);
  /* données du jeu : 1 = déjà en local (ou rien à télécharger) ; sinon progression du téléchargement initial */
  const dataPctRef = useRef(1);
  const dataStartedRef = useRef(false);
  useEffect(() => {
    if (dataStartedRef.current) return;
    dataStartedRef.current = true;
    isDataInstalled().then((ok) => {
      if (ok) return;
      dataPctRef.current = 0;
      const attempt = () =>
        installData((p) => { dataPctRef.current = p; }).then((good) => {
          if (!good) { dataPctRef.current = 0.02; window.setTimeout(attempt, 4000); }
        });
      attempt();
    });
  }, []);

  const runLoader = (label: string, done: () => void, cinematic = false) => {
    setLoad({ label, cinematic });
    const t0 = performance.now();
    const dur = cinematic ? INTRO_MS : 2700;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      /* intro : progression lente et régulière, quelques paliers ; course : démarrage rapide */
      const eTime = cinematic ? p * p * (3 - 2 * p) * 0.35 + p * 0.65 : 1 - Math.pow(1 - p, 3);
      const dp = cinematic ? dataPctRef.current : 1;
      const waiting = dp < 1;
      const e = waiting ? Math.min(eTime, 0.04 + dp * 0.96) : eTime;
      if (loaderBarRef.current) loaderBarRef.current.style.width = `${(e * 100).toFixed(1)}%`;
      if (loaderCarRef.current) loaderCarRef.current.style.left = `calc(${(e * 100).toFixed(1)}% - 16px)`;
      if (loaderPctRef.current) loaderPctRef.current.textContent = `${Math.round(e * 100)} %`;
      if (loaderStageRef.current) {
        loaderStageRef.current.textContent = cinematic
          ? waiting && eTime > e ? `TÉLÉCHARGEMENT DES DONNÉES DU JEU… ${Math.round(dp * 100)} %`
          : e < 0.2 ? "INITIALISATION DU MOTEUR 3D…"
            : e < 0.42 ? "CHARGEMENT DES CIRCUITS…"
            : e < 0.64 ? "ASSEMBLAGE DES VOITURES…"
            : e < 0.86 ? "MISE EN GRILLE DES PILOTES…"
            : "FEUX DE DÉPART…"
          : e < 0.38 ? "MISE EN GRILLE DES PILOTES…" : e < 0.74 ? "CHAUFFE DES MOTEURS…" : "FEUX DE DÉPART…";
      }
      if (p < 1 || waiting) requestAnimationFrame(tick);
      else window.setTimeout(() => { setLoad(null); done(); }, 260);
    };
    requestAnimationFrame(tick);
  };

  const update = (fn: (s: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = fn(prev);
      persistSave(next);
      return next;
    });
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const api = createGame(mount, {
      onReady: (mp) => {
        setMapPath(mp);
        setSession("PRÊT À ROULER");
        if (firstReadyRef.current) {
          firstReadyRef.current = false;
          runLoader(pendingLabelRef.current, () => setPhase("intro"), true);
        }
      },
      onSession: (s) => setSession(s),
      onCountdown: (n) => {
        setCountdown(n);
        if (cdTimerRef.current !== null) window.clearTimeout(cdTimerRef.current);
        if (n === 0) {
          cdTimerRef.current = window.setTimeout(() => {
            setCountdown(null);
            cdTimerRef.current = null;
          }, 950);
        }
      },
      onGo: () => {
        setPhase("race");
        setGoFlash((k) => k + 1);
      },
      onLap: (lap, last, _best, total) => {
        // lap = tour qui commence ; au-delà du total, c'est l'arrivée (pas de toast)
        if (lap <= total && last !== null) {
          setToast({
            label: lap === total ? "DERNIER TOUR" : `TOUR ${String(lap).padStart(2, "0")}`,
            time: fmt(last),
          });
        }
      },
      onFrame: (f: FrameData) => {
        if (speedRef.current) speedRef.current.textContent = String(Math.round(f.speedKmh)).padStart(3, "0");
        if (timerRef.current) timerRef.current.textContent = fmt(f.timerMs);
        if (bestRef.current) bestRef.current.textContent = fmt(f.bestMs);
        if (gearRef.current) gearRef.current.textContent = f.gear;
        if (lapRef.current) lapRef.current.textContent = String(f.lap).padStart(2, "0");
        if (posRef.current) posRef.current.textContent = String(f.position).padStart(2, "0");
        if (rpmBarRef.current) {
          rpmBarRef.current.style.width = `${Math.round(f.rpm * 100)}%`;
          rpmBarRef.current.classList.toggle("redline", f.rpm > 0.86);
        }
        if (nitroBarRef.current) {
          nitroBarRef.current.style.width = `${Math.round(f.nitro * 100)}%`;
          nitroBarRef.current.classList.toggle("active", f.nitroActive);
        }
        if (dmgBarRef.current) {
          const integ = Math.max(0, 100 - f.damage);
          dmgBarRef.current.style.width = `${integ}%`;
          dmgBarRef.current.className = integ < 35 ? "crit" : integ < 65 ? "warn" : "";
        }
        if (rpmValRef.current) rpmValRef.current.textContent = f.rpmLabel;
        if (vignetteRef.current)
          vignetteRef.current.style.opacity = String(Math.max(0, f.speed01 - 0.42) * 1.1);
        f.cars.forEach((c, i) => {
          const dot = mapDotsRef.current[i];
          if (dot) {
            dot.setAttribute("cx", c.x.toFixed(1));
            dot.setAttribute("cy", c.y.toFixed(1));
          }
        });
        setInRadar((prev) => (prev === f.inRadar ? prev : f.inRadar));
      },
      onWrongWay: (v) => setWrongWay(v),
      onRadar: (d) => {
        setRadar({ speed: d.speed, limit: d.limit });
        window.setTimeout(() => setRadar(null), 2600);
      },
      onResults: (r) => {
        setResults(r);
        setPhase("finished");
      },
      onPauseChange: (p) => {
        if (p) {
          setPhase((prev) => {
            if (prev === "race" || prev === "countdown") prePauseRef.current = prev;
            return "paused";
          });
        } else {
          setPhase((prev) => (prev === "paused" ? prePauseRef.current : prev));
        }
      },
    });
    apiRef.current = api as unknown as { [k: string]: unknown };

    // chargement du premier niveau pour le fond animé
    const s = loadSave();
    const lv = Math.min(s.unlocked - 1, TOTAL_LEVELS - 1);
    loadedLevelRef.current = lv;
    loadedKeyRef.current = `${lv}|${s.selected}|${s.damage[s.selected] ?? 0}`;
    pendingLabelRef.current = levelDef(lv).track.name;
    (api as ReturnType<typeof createGame>).loadLevel(
      levelDef(lv),
      carById(s.selected),
      s.damage[s.selected] ?? 0
    );

    return () => {
      (api as ReturnType<typeof createGame>).dispose();
      apiRef.current = null;
    };
  }, []);

  // bouton « Installer l'application » (PWA : Windows, Android, ChromeOS)
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as InstallPromptEvent);
    };
    const onInstalled = () => setInstallEvt(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    if (!volToast) return;
    const id = window.setTimeout(() => setVolToast(null), 1400);
    return () => window.clearTimeout(id);
  }, [volToast]);

  // touches volume (+ / -) et musique (M)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Equal" || e.code === "NumpadAdd") {
        volumeRef.current = Math.min(1.5, volumeRef.current + 0.1);
        game().setVolume(volumeRef.current);
        setVolToast(`VOLUME ${Math.round(volumeRef.current * 100)} %`);
      } else if (e.code === "Minus" || e.code === "NumpadSubtract") {
        volumeRef.current = Math.max(0, volumeRef.current - 0.1);
        game().setVolume(volumeRef.current);
        setVolToast(`VOLUME ${Math.round(volumeRef.current * 100)} %`);
      } else if (e.code === "KeyM") {
        setMusicOn((s) => {
          game().setMusic(!s);
          setVolToast(!s ? "MUSIQUE ON" : "MUSIQUE OFF");
          return !s;
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const game = () => apiRef.current as unknown as ReturnType<typeof createGame>;

  useEffect(() => {
    phaseRef.current = phase;
    if (!isTouch) return;
    if (phase === "countdown") calibrateGyro();
    if (phase !== "race" && phase !== "countdown") game().setSteer(0);
  }, [phase, isTouch]);

  // mobile : accélération auto + direction selon le mode choisi
  useEffect(() => {
    if (!isTouch) return;
    game().setMobile(true);
    if (save.touchMode !== "gyro") {
      setTiltOn(false);
      game().setSteer(null);
      return;
    }
    /* Gyroscope : on lit la gravité (devicemotion) dans le repère de l'écran, ce qui marche
       dans les 4 orientations et sur Android comme sur iOS (signe inversé détecté automatiquement). */
    const GMAX = 0.5; // sin(30°) : plein braquage à ~30° d'inclinaison
    const onMotion = (e: DeviceMotionEvent) => {
      const g = e.accelerationIncludingGravity;
      if (!g || g.x == null || g.y == null) return;
      gyroSeenRef.current = true;
      const raw = ((screen.orientation?.angle ?? (window as unknown as { orientation?: number }).orientation ?? 0) % 360 + 360) % 360;
      const up = raw === 90 ? g.x : raw === 270 ? -g.x : raw === 180 ? -g.y : g.y;
      const flip = up >= 0 ? 1 : -1;
      const comp = raw === 90 ? g.y : raw === 270 ? -g.y : raw === 180 ? g.x : -g.x;
      const tilt = Math.max(-1, Math.min(1, (flip * comp) / 9.81));
      gyroRawRef.current = tilt;
      if (!tiltOn) setTiltOn(true);
      if (phaseRef.current !== "race" && phaseRef.current !== "countdown") return;
      let v = (tilt - gyroBaseRef.current) / GMAX;
      v = Math.max(-1, Math.min(1, v));
      const dz = 0.07;
      v = Math.abs(v) < dz ? 0 : Math.sign(v) * ((Math.abs(v) - dz) / (1 - dz));
      gyroSmoothRef.current += (v - gyroSmoothRef.current) * 0.4;
      game().setSteer(gyroSmoothRef.current);
    };
    window.addEventListener("devicemotion", onMotion);
    gyroSeenRef.current = false;
    setGyroDead(false);
    const deadTimer = window.setTimeout(() => { if (!gyroSeenRef.current) setGyroDead(true); }, 3000);
    return () => {
      window.removeEventListener("devicemotion", onMotion);
      window.clearTimeout(deadTimer);
      game().setSteer(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTouch, save.touchMode]);

  const ensureLoaded = (lv: number, force = false) => {
    // clé = niveau + voiture + dégâts : changer de voiture ou réparer recharge bien le moteur
    const dmg = save.damage[save.selected] ?? 0;
    const key = `${lv}|${save.selected}|${dmg}`;
    if (force || loadedKeyRef.current !== key) {
      game().loadLevel(levelDef(lv), carById(save.selected), dmg);
      loadedKeyRef.current = key;
      loadedLevelRef.current = lv;
    }
  };

  const launch = (lv: number) => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (isTouch) {
      // verrouillage paysage + permission gyroscope (iOS)
      try {
        const so = screen.orientation as unknown as { lock?: (o: string) => Promise<void> };
        so.lock?.("landscape").catch(() => undefined);
      } catch { /* non supporté */ }
      askMotionPermission();
      calibrateGyro();
    }
    setResults(null);
    setToast(null);
    setRadar(null);
    setLevel(lv);
    ensureLoaded(lv, true);
    runLoader(levelDef(lv).track.name, () => {
      if (!save.tutorialDone) {
        setTutStep(0);
        return;
      }
      setPhase("countdown");
      game().startRace();
    });
  };

  const finishTutorial = () => {
    update((s) => ({ ...s, tutorialDone: true }));
    setTutStep(null);
    setPhase("countdown");
    game().startRace();
  };

  const onStick = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = stickRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
    game().setSteer(dx);
    const knob = el.firstElementChild as HTMLElement | null;
    if (knob) knob.style.transform = `translate(${dx * 32}px, 0)`;
  };

  const openGarage = () => {
    setPhase("garage");
    ensureLoaded(level);
    game().closeGuide();
    game().toMenu();
  };

  const toMenu = () => {
    setResults(null);
    setToast(null);
    setCountdown(null);
    setPhase("intro");
    game().toMenu();
  };

  const toggleSound = () => {
    setSoundOn((s) => {
      game().setSound(!s);
      return !s;
    });
  };

  const buyCar = (id: string) => {
    const car = carById(id);
    if (save.owned.includes(id)) return;
    if (save.credits < car.price) return;
    if (save.unlocked < car.unlockLevel) return;
    update((s) => ({ ...s, credits: s.credits - car.price, owned: [...s.owned, id], selected: id }));
  };

  const selectCar = (id: string) => {
    if (!save.owned.includes(id)) return;
    update((s) => ({ ...s, selected: id }));
  };

  /* récompenses de la course terminée */
  const starsEarned = results ? starsForPosition(results.position) : 0;
  const gross = results ? payoutFor(results.position, level) + starsEarned * 40 : 0;
  const fineTotal = results?.fines ?? 0;
  const net = Math.max(0, gross - fineTotal);

  const applyResults = () => {
    if (!results) return;
    update((s) => {
      const stars = [...s.stars];
      const bestPos = [...s.bestPos];
      stars[level] = Math.max(stars[level], starsEarned);
      bestPos[level] = bestPos[level] === 0 ? results.position : Math.min(bestPos[level], results.position);
      const unlocked = results.position <= 3 ? Math.max(s.unlocked, Math.min(TOTAL_LEVELS, level + 2)) : s.unlocked;
      const damage = { ...s.damage, [selectedCar.id]: results.damage };
      return { ...s, credits: s.credits + net, stars, bestPos, unlocked, damage };
    });
  };
  const resultsAppliedRef = useRef(false);
  useEffect(() => {
    if (phase === "finished" && results && !resultsAppliedRef.current) {
      resultsAppliedRef.current = true;
      applyResults();
    }
    if (phase !== "finished") resultsAppliedRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, results]);

  const lightsOn = countdown === 3 ? 2 : countdown === 2 ? 4 : countdown === 1 ? 5 : 0;
  const hudVisible = phase === "countdown" || phase === "race" || phase === "paused" || phase === "finished";
  const totalStars = save.stars.reduce((a, b) => a + b, 0);
  const selectedCar = carById(save.selected);
  const trackNow = levelDef(level).track;

  return (
    <div className={`game-shell${isTouch ? " touch-ui" : ""}`}>
      <div id="viewport" ref={mountRef} aria-label="Vue 3D du circuit">
        <div className="scanlines" aria-hidden="true" />
        <div className="grain" aria-hidden="true" />
        <div className="speed-vignette" ref={vignetteRef} aria-hidden="true" />

        <header className="topline">
          <a className="brand" href="#" onClick={(e) => e.preventDefault()}>
            <span className="brand-mark">A</span> APEX
            <span className="brand-sub">MOTORSPORT</span>
          </a>
          <div className="session">
            <span className="live-dot" /> TRACK SESSION <span className="divider">/</span>
            <span className="session-state">{session}</span>
          </div>
          <div className="top-right">
            <span className="credits-chip" title="Crédits">
              <b>₵</b> {save.credits.toLocaleString("fr-FR")}
            </span>
            <span className="credits-chip stars-chip" title="Étoiles">
              <Star on /> {totalStars}
            </span>
            <button
              className={`icon-button ${musicOn ? "" : "muted"}`}
              aria-label="Musique"
              onClick={() => setMusicOn((s) => { game().setMusic(!s); return !s; })}
            >
              ♫ <span>MUSIQUE</span>
            </button>
            <button className={`icon-button ${soundOn ? "" : "muted"}`} aria-label="Son" onClick={toggleSound}>
              {soundOn ? "♪" : "✕"} <span>SON</span>
            </button>
          </div>
        </header>
        <div className="checker-strip-top" aria-hidden="true" />

        {(phase === "loading" || load) && (
          <div className={load?.cinematic || phase === "loading" ? "loader cinematic" : "loader"}>
            {(load?.cinematic || phase === "loading") && (
              <>
                <i className="cine-bar top" aria-hidden="true" />
                <i className="cine-bar bottom" aria-hidden="true" />
                <i className="cine-streaks" aria-hidden="true" />
                <div className="cine-logo" aria-hidden="true">
                  <b>APEX</b>
                  <span>TRACK DAY</span>
                </div>
              </>
            )}
            <div className="loader-card">
              <div className="eyebrow"><span className="eyebrow-line" /> PRÉPARATION DE LA SESSION</div>
              <h3>{load?.label ?? "CLUB CIRCUIT"}</h3>
              <div className="loader-track">
                <i ref={loaderBarRef} />
                <em ref={loaderCarRef}>
                  <svg viewBox="0 0 64 26" aria-hidden="true">
                    <path d="M3 17 L9 11 L20 9 L28 4 L44 4 L53 10 L61 13 L61 17 Z" fill="#e10600" />
                    <path d="M28 5 L42 5 L48 9 L26 9 Z" fill="#0d1117" />
                    <circle cx="16" cy="18" r="5.5" fill="#111318" />
                    <circle cx="16" cy="18" r="2.2" fill="#9aa0a8" />
                    <circle cx="48" cy="18" r="5.5" fill="#111318" />
                    <circle cx="48" cy="18" r="2.2" fill="#9aa0a8" />
                  </svg>
                </em>
              </div>
              <div className="loader-meta">
                <span ref={loaderStageRef}>MISE EN GRILLE DES {PILOTS} PILOTES…</span>
                <strong ref={loaderPctRef}>0 %</strong>
              </div>
              <small className="loader-tip">ASTUCE — {TIPS[level % TIPS.length]}</small>
            </div>
          </div>
        )}

        {goFlash > 0 && <div key={goFlash} className="start-flash" aria-hidden="true" />}

        {phase === "intro" && (
          <section className="intro">
            <div className="intro-copy">
              <div className="eyebrow"><span className="eyebrow-line" /> CARRIÈRE PILOTE</div>
              <h1>LA PISTE<i>VOUS ATTEND.</i></h1>
              <p>
                40 niveaux, 8 circuits, 8 voitures de légende.
                <br />
                Terminez dans le top 3 pour décrocher les étoiles et débloquer la suite.
              </p>
              <div className="intro-actions">
                <button className="primary-button" onClick={openGarage}>
                  <span>CONTINUER LA CARRIÈRE</span><b>↗</b>
                </button>
                {installEvt && (
                  <button
                    className="guide-button"
                    onClick={() => {
                      const evt = installEvt;
                      setInstallEvt(null);
                      void evt.prompt();
                    }}
                  >
                    ⤓ <span>INSTALLER L'APPLICATION</span>
                  </button>
                )}
              </div>
              <div className="intro-note">
                {TOTAL_LEVELS} NIVEAUX <span>·</span> {TRACKS.length} CIRCUITS <span>·</span> {PILOTS} PILOTES
              </div>
            </div>
            <aside className="grid-list">
              <header><b>PROGRESSION</b><span>SAISON 01</span></header>
              <div className="prog-block">
                <div className="prog-row">
                  <span>NIVEAU ACTUEL</span>
                  <strong>{String(save.unlocked).padStart(2, "0")} / {TOTAL_LEVELS}</strong>
                </div>
                <div className="prog-bar"><i style={{ width: `${(save.unlocked / TOTAL_LEVELS) * 100}%` }} /></div>
                <div className="prog-row">
                  <span>ÉTOILES</span>
                  <strong>{totalStars} / {TOTAL_LEVELS * 3}</strong>
                </div>
                <div className="prog-bar amber"><i style={{ width: `${(totalStars / (TOTAL_LEVELS * 3)) * 100}%` }} /></div>
                <div className="prog-row">
                  <span>VOITURE</span>
                  <strong>{selectedCar.name}</strong>
                </div>
                <div className="prog-row">
                  <span>ÉTAT</span>
                  <strong className={(save.damage[selectedCar.id] ?? 0) > 35 ? "dmg-warn" : ""}>
                    {100 - (save.damage[selectedCar.id] ?? 0)} %
                  </strong>
                </div>
                <div className="prog-row">
                  <span>GARAGE</span>
                  <strong>{save.owned.length} / {CARS.length}</strong>
                </div>
              </div>
              <footer>TOP 3 REQUIS POUR PASSER AU NIVEAU SUIVANT</footer>
            </aside>
          </section>
        )}

        {phase === "garage" && (
          <section className="garage">
            <div className="garage-card">
              <header className="garage-head">
                <div>
                  <div className="eyebrow"><span className="eyebrow-line" /> BUREAU DES ENGAGEMENTS</div>
                  <h2>CHOISISSEZ<i>VOTRE COURSE.</i></h2>
                </div>
                <div className="garage-head-right">
                  <div className="credits-chip big"><b>₵</b> {save.credits.toLocaleString("fr-FR")}</div>
                  <button className="guide-button" onClick={toMenu}>⌂ <span>RETOUR</span></button>
                </div>
              </header>

              <div className="garage-body">
                <div className="levels-panel">
                  <header>CIRCUITS & NIVEAUX</header>
                  <div className="levels-grid">
                    {Array.from({ length: TOTAL_LEVELS }, (_, i) => {
                      const ld = levelDef(i);
                      const locked = i >= save.unlocked;
                      const st = save.stars[i];
                      return (
                        <button
                          key={i}
                          className={`level-node d${ld.track.difficulty} ${locked ? "locked" : ""} ${i === level ? "sel" : ""}`}
                          disabled={locked}
                          onClick={() => { setLevel(i); ensureLoaded(i); }}
                          title={`${ld.track.name} · ${ld.track.style}`}
                        >
                          <em>{String(i + 1).padStart(2, "0")}</em>
                          <small>{ld.track.name}</small>
                          <span className="node-stars">
                            <Star on={st >= 1} /><Star on={st >= 2} /><Star on={st >= 3} />
                          </span>
                          {locked && <i className="lock" />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="diff-legend">
                    <span><i className="d1" /> FACILE</span>
                    <span><i className="d3" /> MOYEN</span>
                    <span><i className="d5" /> EXPERT</span>
                  </div>
                </div>

                <div className="shop-panel">
                  <header>CONCESSIONNAIRE — NOUVELLE VOITURE TOUS LES 5 NIVEAUX</header>
                  <div className="shop-list">
                    {CARS.map((c) => {
                      const owned = save.owned.includes(c.id);
                      const avail = save.unlocked >= c.unlockLevel;
                      const afford = save.credits >= c.price;
                      const sel = save.selected === c.id;
                      return (
                        <div key={c.id} className={`shop-card ${sel ? "sel" : ""} ${!avail ? "locked" : ""}`}>
                          <div className="shop-swatches">
                            <i style={{ background: c.paintCss }} />
                            {c.stripe !== null && <i style={{ background: "#" + c.stripe.toString(16).padStart(6, "0") }} />}
                          </div>
                          <div className="shop-info">
                            <strong>{c.name} <em>N°{c.number}</em></strong>
                            <small>{c.desc}</small>
                            <div className="stat-bars">
                              <span data-l="VIT"><i style={{ width: `${clamp01(((c.topSpeed - 70) / 24)) * 100}%` }} /></span>
                              <span data-l="ACC"><i style={{ width: `${clamp01((c.accel - 1) / 0.36) * 100}%` }} /></span>
                              <span data-l="ADH"><i style={{ width: `${clamp01((c.grip - 1) / 0.26) * 100}%` }} /></span>
                            </div>
                          </div>
                          <div className="shop-cta">
                            {!avail ? (
                              <span className="price lock-price">NIV. {c.unlockLevel}</span>
                            ) : owned ? (
                              <button className={sel ? "guide-button mini on" : "guide-button mini"} onClick={() => selectCar(c.id)}>
                                {sel ? "✓ CHOISIE" : "CHOISIR"}
                              </button>
                            ) : (
                              <button
                                className={`primary-button mini ${afford ? "" : "disabled"}`}
                                disabled={!afford}
                                onClick={() => buyCar(c.id)}
                              >
                                <span>₵ {c.price.toLocaleString("fr-FR")}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <footer className="garage-foot">
                {(save.damage[selectedCar.id] ?? 0) > 0 && (
                  <div className="dmg-chip">
                    <span>
                      {selectedCar.name} ENDOMMAGÉE — {save.damage[selectedCar.id]} %
                      {save.damage[selectedCar.id]! > 50 ? " · PERFORMANCES RÉDUITES" : ""}
                    </span>
                    <button
                      className="guide-button mini"
                      disabled={save.credits < repairCost(save.damage[selectedCar.id] ?? 0)}
                      onClick={() =>
                        update((s) => ({
                          ...s,
                          credits: s.credits - repairCost(s.damage[selectedCar.id] ?? 0),
                          damage: { ...s.damage, [selectedCar.id]: 0 },
                        }))
                      }
                    >
                      RÉPARER ₵{repairCost(save.damage[selectedCar.id] ?? 0).toLocaleString("fr-FR")}
                    </button>
                  </div>
                )}
                {isTouch && (
                  <div className="mode-chips">
                    <span>CONTRÔLES</span>
                    {(["buttons", "stick", "gyro"] as const).map((m) => (
                      <button
                        key={m}
                        className={`chip ${save.touchMode === m ? "on" : ""}`}
                        onClick={() => { if (m === "gyro") askMotionPermission(); update((s) => ({ ...s, touchMode: m })); }}
                      >
                        {m === "buttons" ? "BOUTONS" : m === "stick" ? "STICK" : "GYRO"}
                      </button>
                    ))}
                  </div>
                )}
                <div className="race-brief">
                  <b>NIVEAU {String(level + 1).padStart(2, "0")}</b>
                  <span>{trackNow.name} · {trackNow.style} · {trackNow.theme.label}</span>
                  <span className="diff-pips">
                    {Array.from({ length: 5 }, (_, i) => (
                      <i key={i} className={i < trackNow.difficulty ? "on" : ""} />
                    ))}
                  </span>
                </div>
                <button className="primary-button" onClick={() => launch(level)}>
                  <span>LANCER LA SESSION</span><b>↗</b>
                </button>
              </footer>
            </div>
          </section>
        )}

        {phase === "guide" && (
          <section className="guide" role="dialog" aria-modal="true" aria-labelledby="guideTitle">
            <div className="guide-card">
              <button className="guide-close" aria-label="Fermer" onClick={() => { setPhase("intro"); game().closeGuide(); }}>×</button>
              <div className="eyebrow"><span className="eyebrow-line" /> BRIEFING PILOTE</div>
              <h2 id="guideTitle">TROUVEZ<i>VOTRE LIGNE.</i></h2>
              <p className="guide-lead">Un tour de reconnaissance pendant que la caméra survole la piste. Attention aux zones radar : lever le pied rapporte.</p>
              <div className="guide-steps">
                <article><b>01</b><div><strong>REPÉREZ LA PISTE</strong><p>Suivez l'asphalte entre les bordures. Panneaux numérotés et tribune aident à lire les abords.</p></div></article>
                <article><b>02</b><div><strong>PRÉPAREZ LE VIRAGE</strong><p>Freinez en ligne droite, écartez-vous vers l'extérieur, puis regardez la sortie.</p></div></article>
                <article><b>03</b><div><strong>VIREZ, PUIS ACCÉLÉREZ</strong><p>Touchez la corde au milieu, redressez vers l'extérieur, accélérez progressivement.</p></div></article>
              </div>
              <div className="guide-tip">
                <span>RADAR</span>
                <p>Les panneaux ronds rouges annoncent une limitation. Un flash coûte {RADAR_FINE} ₵ — gardez un œil sur le compteur.</p>
              </div>
              <div className="guide-footer">
                <span><kbd>W</kbd> GAZ <kbd>A</kbd><kbd>D</kbd> DIRIGER <kbd>S</kbd> FREIN <kbd>MAJ</kbd> NITRO <kbd>+/-</kbd> VOLUME</span>
                <button className="primary-button" onClick={() => launch(level)}><span>J'AI COMPRIS</span><b>↗</b></button>
              </div>
            </div>
          </section>
        )}

        {hudVisible && (
          <div className="hud">
            <div className="hud-top">
              <div className="hud-card position">
                <strong ref={posRef}>09</strong>
                <span>POSITION<b>/ {String(PILOTS).padStart(2, "0")}</b></span>
              </div>
              <div className="hud-card lapcard">
                <small>TOUR · NIV. {String(level + 1).padStart(2, "0")}</small>
                <strong>
                  <span ref={lapRef}>01</span>
                  <i> / {String(levelDef(level).laps).padStart(2, "0")}</i>
                </strong>
              </div>
              <div className="hud-card timer">
                <small>TEMPS AU TOUR</small>
                <strong ref={timerRef}>00:00.000</strong>
                <small className="best">MEILLEUR <span ref={bestRef}>--:--.---</span></small>
              </div>
            </div>

            {isTouch && (phase === "race" || phase === "countdown") && (
              <button
                className="pause-btn"
                aria-label="Pause"
                onPointerDown={(e) => { e.preventDefault(); game().pause(); }}
              >
                <i /><i />
              </button>
            )}

            {inRadar !== null && phase === "race" && (
              <div className="radar-zone"><span>⌖</span> RADAR {inRadar} KM/H</div>
            )}

            <div className="hud-bottom">
              <div className="speed">
                <strong ref={speedRef}>000</strong>
                <span>KM/H</span>
              </div>
              <div className="hud-card gearcard">
                <small>VITESSE</small>
                <strong ref={gearRef}>N</strong>
              </div>
              <div className="hud-card dmgcard">
                <small>ÉTAT</small>
                <div className="dmg-bar"><i ref={dmgBarRef} /></div>
              </div>
              <div className="hud-card rpm">
                <div className="rpm-head"><span>RÉGIME MOTEUR</span><span ref={rpmValRef}>IDLE</span></div>
                <div className="rpm-bar"><i ref={rpmBarRef} /></div>
                <div className="rpm-numbers"><span>1</span><span>3</span><span>5</span><span>7</span><span>9</span></div>
                <div className="nitro-head"><span>NITRO</span><kbd>MAJ</kbd></div>
                <div className="nitro-bar"><i ref={nitroBarRef} /></div>
              </div>
              <div className="hud-card minimap">
                <i className="radar-sweep" aria-hidden="true" />
                <svg viewBox="0 0 100 66" aria-hidden="true">
                  <circle cx="50" cy="33" r="12" className="map-ring" />
                  <circle cx="50" cy="33" r="24" className="map-ring" />
                  <line x1="50" y1="4" x2="50" y2="62" className="map-ring" />
                  <line x1="6" y1="33" x2="94" y2="33" className="map-ring" />
                  <polyline points={mapPath} className="map-line" />
                  {DOT_COLORS.map((c, i) => {
                    const you = i === DOT_COLORS.length - 1;
                    return (
                      <circle
                        key={c}
                        ref={(el) => { mapDotsRef.current[i] = el; }}
                        r={you ? 3.1 : 2}
                        cx="50" cy="60" fill={c}
                        className={you ? "map-dot you" : "map-dot"}
                      />
                    );
                  })}
                </svg>
                <span>RADAR <b>{trackNow.name}</b></span>
              </div>
            </div>
          </div>
        )}

        {countdown !== null && (
          <div className="countdown">
            <div className="start-lights">
              {[0, 1, 2, 3, 4].map((i) => <span key={i} className={i < lightsOn ? "on" : ""} />)}
            </div>
            <strong key={countdown} className={countdown === 0 ? "go" : ""}>
              {countdown === 0 ? "GO" : countdown}
            </strong>
          </div>
        )}

        {wrongWay && phase === "race" && (
          <div className="wrongway"><span>⚠</span> MAUVAIS SENS — FAITES DEMI-TOUR</div>
        )}

        {radar && (
          <div className="radar-flash">
            <b>FLASH RADAR</b>
            <span>{radar.speed} KM/H · LIMITE {radar.limit}</span>
            <em>AMENDE −{RADAR_FINE} ₵</em>
          </div>
        )}

        {toast && !radar && (
          <div className="lap-toast" key={toast.label}>
            <b>{toast.label}</b>
            <span>DERNIER TOUR {toast.time}</span>
          </div>
        )}

        {volToast && <div className="vol-toast">{volToast}</div>}

        {isTouch && hudVisible && (
          <div className="touch-controls">
            <div className="touch-left">
              {save.touchMode === "stick" && (
                <div
                  className="stick"
                  ref={stickRef}
                  onPointerDown={(e) => { e.preventDefault(); (e.target as HTMLElement).setPointerCapture?.(e.pointerId); onStick(e); }}
                  onPointerMove={(e) => { if (e.buttons) onStick(e); }}
                  onPointerUp={() => game().setSteer(0)}
                  onPointerCancel={() => game().setSteer(0)}
                >
                  <i />
                </div>
              )}
              {(save.touchMode === "buttons" || (save.touchMode === "gyro" && gyroDead)) && (
                <>
                  <button
                    className="touch-btn"
                    onPointerDown={(e) => { e.preventDefault(); game().input("left", true); }}
                    onPointerUp={() => game().input("left", false)}
                    onPointerLeave={() => game().input("left", false)}
                    onPointerCancel={() => game().input("left", false)}
                  >
                    <svg viewBox="0 0 24 24" width="26" height="26"><path d="M15 4 L7 12 L15 20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </button>
                  <button
                    className="touch-btn"
                    onPointerDown={(e) => { e.preventDefault(); game().input("right", true); }}
                    onPointerUp={() => game().input("right", false)}
                    onPointerLeave={() => game().input("right", false)}
                    onPointerCancel={() => game().input("right", false)}
                  >
                    <svg viewBox="0 0 24 24" width="26" height="26"><path d="M9 4 L17 12 L9 20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </button>
                </>
              )}
              {save.touchMode === "gyro" && tiltOn && !gyroDead && (
                <div className="tilt-hint" onPointerDown={calibrateGyro} role="button" aria-label="Recalibrer le gyroscope">
                  <svg viewBox="0 0 48 24" width="64" height="32" aria-hidden="true">
                    <path d="M6 18 A18 18 0 0 1 42 18" fill="none" stroke="rgba(230,236,242,0.4)" strokeWidth="2" />
                    <circle cx="24" cy="7" r="4" fill="#4fc3ff" />
                  </svg>
                  <small>TOUCHER = CALIBRER</small>
                </div>
              )}
            </div>
            <div className="touch-right">
              <button
                className="touch-btn nitro"
                onPointerDown={(e) => { e.preventDefault(); game().input("nitro", true); }}
                onPointerUp={() => game().input("nitro", false)}
                onPointerLeave={() => game().input("nitro", false)}
                onPointerCancel={() => game().input("nitro", false)}
              >N₂O</button>
              <button
                className="touch-btn brake"
                onPointerDown={(e) => { e.preventDefault(); game().input("down", true); }}
                onPointerUp={() => game().input("down", false)}
                onPointerLeave={() => game().input("down", false)}
                onPointerCancel={() => game().input("down", false)}
              >FREIN</button>
            </div>
          </div>
        )}

        {isTouch && (
          <div className="rotate-hint" aria-hidden="true">
            <svg viewBox="0 0 64 64" width="56" height="56">
              <rect x="14" y="8" width="36" height="48" rx="5" fill="none" stroke="currentColor" strokeWidth="3" />
              <path d="M52 40 a20 20 0 0 1 -34 10" fill="none" stroke="#ff2b33" strokeWidth="4" strokeLinecap="round" />
              <path d="M14 46 l4 8 l8 -3" fill="none" stroke="#ff2b33" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <strong>TOURNEZ L'APPAREIL</strong>
            <small>MODE PAYSAGE REQUIS</small>
          </div>
        )}

        {tutStep !== null && (
          <div className="tutorial">
            <div className="tutorial-card">
              <div className="eyebrow"><span className="eyebrow-line" /> TUTORIEL — {tutStep + 1} / {TUT_STEPS.length}</div>
              <h2>{TUT_STEPS[tutStep].title}</h2>
              <div className="tut-keys">
                {TUT_STEPS[tutStep].keys.map((k) => <kbd key={k}>{k}</kbd>)}
              </div>
              <p>{TUT_STEPS[tutStep].text}</p>
              <div className="tut-actions">
                <button className="guide-button" onClick={finishTutorial}>
                  <span>PASSER</span>
                </button>
                {tutStep < TUT_STEPS.length - 1 ? (
                  <button className="primary-button" onClick={() => setTutStep((s) => (s ?? 0) + 1)}>
                    <span>SUIVANT</span><b>↗</b>
                  </button>
                ) : (
                  <button className="primary-button" onClick={finishTutorial}>
                    <span>C'EST PARTI</span><b>↗</b>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {phase === "paused" && (
          <div className="pause-overlay">
            <div className="pause-card">
              <div className="eyebrow"><span className="eyebrow-line" /> STANDS OUVERTS</div>
              <h2>PAUSE<i>LE CHRONO ATTEND.</i></h2>
              <div className="menu-buttons">
                <button className="primary-button" onClick={() => game().resume()}><span>REPRENDRE LA PISTE</span><b>↗</b></button>
                <button className="guide-button" onClick={() => launch(level)}>↻ <span>RECOMMENCER</span></button>
                <button
                  className="guide-button"
                  onClick={() => { setPhase("guide"); game().openGuide(); }}
                >⌖ <span>BRIEFING CIRCUIT</span></button>
                <button className="guide-button" onClick={openGarage}>⌂ <span>GARAGE & NIVEAUX</span></button>
              </div>
            </div>
          </div>
        )}

        {phase === "finished" && results && (
          <div className="results-overlay">
            <div className="results-card">
              <div className="checker-strip" aria-hidden="true" />
              <div className="results-head">
                <div>
                  <div className="eyebrow"><span className="eyebrow-line" /> NIVEAU {String(level + 1).padStart(2, "0")} — {trackNow.name}</div>
                  <h2 className="results-pos">
                    P{results.position}
                    <i>{results.position === 1 ? "VICTOIRE." : results.position === 2 ? "PODIUM." : results.position === 3 ? "TOP 3." : "HORS DU PODIUM."}</i>
                  </h2>
                  <div className="results-stars">
                    <Star on={starsEarned >= 1} /><Star on={starsEarned >= 2} /><Star on={starsEarned >= 3} />
                    <span>{results.position <= 3 ? "NIVEAU SUIVANT DÉBLOQUÉ" : "TOP 3 REQUIS POUR AVANCER"}</span>
                  </div>
                </div>
                <div className="results-totals">
                  <div><small>TEMPS TOTAL</small><strong>{fmt(results.totalMs)}</strong></div>
                  <div><small>MEILLEUR TOUR</small><strong className="amber">{fmt(results.bestMs)}</strong></div>
                  <div><small>GAINS</small><strong className="green">+{gross.toLocaleString("fr-FR")} ₵</strong></div>
                  {fineTotal > 0 && <div><small>RADARS</small><strong className="red">−{fineTotal.toLocaleString("fr-FR")} ₵</strong></div>}
                  {results.damage > 0 && (
                    <div><small>DÉGÂTS</small><strong className="red">{results.damage} % · RÉPAR. {repairCost(results.damage).toLocaleString("fr-FR")} ₵</strong></div>
                  )}
                </div>
              </div>
              <div className="results-body">
                <div className="results-laps">
                  <header>TOURS</header>
                  {results.lapTimes.map((t, i) => (
                    <div key={i} className={`lap-row ${results.bestMs !== null && Math.abs(t - results.bestMs) < 1 ? "best" : ""}`}>
                      <span>TOUR {i + 1}</span><b>{fmt(t)}</b>
                    </div>
                  ))}
                </div>
                <div className="results-standings">
                  <header>CLASSEMENT</header>
                  {results.standings.map((s, i) => (
                    <div key={s.name} className={`stand-row ${s.isPlayer ? "you" : ""} ${i < 3 ? `podium p${i + 1}` : ""}`}>
                      <em>P{i + 1}</em>
                      <i style={{ background: s.colorCss }} />
                      <strong>{s.name}</strong>
                      <span>{s.finished ? fmt(s.totalMs) : s.status}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="results-actions">
                {results.position <= 3 && level + 1 < TOTAL_LEVELS && (
                  <button className="primary-button" onClick={() => launch(level + 1)}>
                    <span>NIVEAU SUIVANT</span><b>↗</b>
                  </button>
                )}
                <button className="guide-button" onClick={() => launch(level)}>↻ <span>REJOUER</span></button>
                <button className="guide-button" onClick={openGarage}>⌂ <span>GARAGE</span></button>
              </div>
            </div>
          </div>
        )}

        <footer className="bottomline">
          <div className="track-name">
            <span className="track-symbol">⌁</span>
            <span>{trackNow.name}<small>{trackNow.style} · {trackNow.theme.label}</small></span>
          </div>
          <button className={`restart ${hudVisible ? "shown" : ""}`} onClick={() => launch(level)}>
            ↻ <span>RECOMMENCER</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
