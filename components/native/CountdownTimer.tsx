"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import { trackEvent } from "@/lib/track";

export type TimerVariant = "standard" | "exam" | "sensory" | "fullscreen";

const PRESETS = [1, 5, 10, 20];
const EXAM_PRESETS = [30, 45, 60, 90]; // exam lengths: quiz, period, exam block, finals
const RING_C = 754; // 2π × r 120

const FREE_THEMES = [
  { value: "classic", label: "Plain" },
  { value: "space", label: "Space" },
  { value: "ocean", label: "Ocean" },
  { value: "seasons", label: "Seasons" },
  { value: "holidays", label: "Holidays" },
] as const;

// The site launches free first (owner-accounts: no sign-in, no checkout, no
// paywall anywhere on the free product), so these five themes are simply the
// tool's themes — the select carries exactly the frozen spec's options, with
// no locked pseudo-value beyond them.

function fmt(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
}

type Status = "ready" | "running" | "paused" | "ended";

export default function CountdownTimer({
  ui,
  variant = "standard",
  toolId = "countdown-timer",
  initialMinutes = 5,
  initialSeconds = 0,
  showTheme = true,
  rememberDuration = false,
}: {
  ui: UiStrings;
  variant?: TimerVariant;
  toolId?: string;
  initialMinutes?: number;
  initialSeconds?: number;
  showTheme?: boolean;
  rememberDuration?: boolean;
}) {
  const [minutes, setMinutes] = useState(initialMinutes);
  const [seconds, setSeconds] = useState(initialSeconds);
  const [label, setLabel] = useState("");
  const [total, setTotal] = useState(initialMinutes * 60 + initialSeconds || 300);
  const [remaining, setRemaining] = useState(initialMinutes * 60 + initialSeconds || 300);
  const [status, setStatus] = useState<Status>("ready");
  const [theme, setTheme] = useState<string>("classic");
  const [volume, setVolume] = useState(variant === "exam" ? 0 : 65);
  const [muted, setMuted] = useState(variant === "exam");
  const [quiet, setQuiet] = useState(variant === "exam");
  const [kidSafe, setKidSafe] = useState(false);
  const [hideDigits, setHideDigits] = useState(false);
  // The live display is the tool's result: working only while the run arms
  // (the kit reports task_start on that move), success once the countdown
  // shows. A 2:30 run must not hold working for its whole length.
  const [live, setLive] = useState(false);
  const [fakeFs, setFakeFs] = useState(false);
  const [fsReal, setFsReal] = useState(false);
  const [holdHint, setHoldHint] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [copied, setCopied] = useState(false);
  // Optional mid-exam reminder (exam variant): one soft chime and a display
  // note when the countdown reaches the chosen mark. remindAt is minutes
  // left; 0 = off.
  const [remindAt, setRemindAt] = useState(0);
  const [remindNote, setRemindNote] = useState("");
  const remindFiredRef = useRef(false);

  const toolRef = useRef<HTMLDivElement | null>(null);
  const liveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endAtRef = useRef(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdActiveRef = useRef(false);
  const audioRef = useRef<AudioContext | null>(null);
  const baseTitleRef = useRef<string>("");

  // URL parameters prefill the timer: ?m=10&s=30 or ?duration=600
  useEffect(() => {
    if (typeof window === "undefined") return;
    baseTitleRef.current = document.title;
    const params = new URLSearchParams(window.location.search);
    const m = Math.min(180, Math.max(0, parseInt(params.get("m") ?? "", 10) || 0));
    const s = Math.min(59, Math.max(0, parseInt(params.get("s") ?? "", 10) || 0));
    const duration = Math.min(180 * 60, Math.max(0, parseInt(params.get("duration") ?? "", 10) || 0));
    const th = params.get("theme");
    if (th && FREE_THEMES.some((t) => t.value === th)) setTheme(th);
    const total2 = duration || m * 60 + s;
    if (total2 > 0) {
      setMinutes(Math.floor(total2 / 60));
      setSeconds(total2 % 60);
      setTotal(total2);
      setRemaining(total2);
    }
    const stored = window.localStorage.getItem("ct-kidsafe");
    if (stored === "1") setKidSafe(true);
    // No URL duration: the generic tool restores the last duration the visitor
    // set (spec sample reload-persistence). Keyword pages keep their promised
    // default; URL parameters always beat the stored value.
    if (total2 <= 0 && rememberDuration) {
      try {
        const saved = JSON.parse(window.localStorage.getItem("ct-timer") ?? "null") as
          | { m?: number; s?: number }
          | null;
        const sm = Math.min(180, Math.max(0, Math.floor(Number(saved?.m) || 0)));
        const ss = Math.min(59, Math.max(0, Math.floor(Number(saved?.s) || 0)));
        const st = sm * 60 + ss;
        if (st > 0) {
          setMinutes(sm);
          setSeconds(ss);
          setTotal(st);
          setRemaining(st);
        }
      } catch {
        /* private mode: the default duration stays */
      }
    }
    return () => {
      if (baseTitleRef.current) document.title = baseTitleRef.current;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rememberDuration]);

  // Persist the set duration so a reload brings it back. minutes/seconds do
  // not change while a run is in progress, so this stores the set duration.
  useEffect(() => {
    if (!rememberDuration) return;
    try {
      window.localStorage.setItem("ct-timer", JSON.stringify({ m: minutes, s: seconds }));
    } catch {
      /* private mode: nothing to store */
    }
  }, [minutes, seconds, rememberDuration]);

  const clearTick = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // One short working phase per run: the frame goes idle -> working on start
  // (the kit's task_start) and working -> success once the live countdown is
  // on screen (the kit's task_complete). Pause, resume and the alarm change
  // nothing after that, so one run counts once.
  const armLive = useCallback(() => {
    if (liveTimerRef.current) clearTimeout(liveTimerRef.current);
    setLive(false);
    liveTimerRef.current = setTimeout(() => setLive(true), 800);
  }, []);

  const clearLive = useCallback(() => {
    if (liveTimerRef.current) {
      clearTimeout(liveTimerRef.current);
      liveTimerRef.current = null;
    }
    setLive(false);
  }, []);

  const playChime = useCallback(() => {
    if (muted || quiet || volume <= 0) return;
    try {
      audioRef.current = audioRef.current ?? new AudioContext();
      const ctx = audioRef.current;
      if (ctx.state === "suspended") void ctx.resume();
      const t0 = ctx.currentTime;
      [880, 660, 523].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const start = t0 + i * 0.45;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.02, volume / 100) , start + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.4);
        osc.connect(gain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.45);
      });
    } catch {
      /* no audio available: the visual alert still runs */
    }
  }, [muted, quiet, volume]);

  const endRun = useCallback(() => {
    clearTick();
    if (liveTimerRef.current) {
      clearTimeout(liveTimerRef.current);
      liveTimerRef.current = null;
    }
    setRemaining(0);
    setStatus("ended");
    if (baseTitleRef.current) document.title = baseTitleRef.current;
    playChime();
  }, [clearTick, playChime]);

  const startTick = useCallback(() => {
    clearTick();
    intervalRef.current = setInterval(() => {
      const rem = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setRemaining((prev) => (prev !== rem ? rem : prev));
      if (rem <= 0) endRun();
    }, 200);
  }, [clearTick, endRun]);

  const start = useCallback(() => {
    const dur = minutes * 60 + seconds;
    if (dur <= 0) return;
    setTotal(dur);
    setRemaining(dur);
    endAtRef.current = Date.now() + dur * 1000;
    setStatus("running");
    armLive();
    remindFiredRef.current = false;
    setRemindNote("");
    if (audioRef.current?.state === "suspended") void audioRef.current.resume();
    startTick();
  }, [armLive, minutes, seconds, startTick]);

  const togglePause = useCallback(() => {
    if (status === "running") {
      setRemaining(Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000)));
      clearTick();
      setStatus("paused");
      if (baseTitleRef.current) document.title = baseTitleRef.current;
    } else if (status === "paused") {
      endAtRef.current = Date.now() + remaining * 1000;
      setStatus("running");
      startTick();
    } else {
      start();
    }
  }, [clearTick, remaining, start, startTick, status]);

  const reset = useCallback(() => {
    clearLive();
    clearTick();
    setStatus("ready");
    setRemaining(total);
    setHoldHint(false);
    setRemindNote("");
    if (baseTitleRef.current) document.title = baseTitleRef.current;
  }, [clearLive, clearTick, total]);

  // Hold-to-stop: the focus lock keeps one tap from ending the class timer.
  const holdMs = kidSafe ? 1500 : 600;

  const onHoldStart = useCallback(() => {
    if (status !== "running") return;
    holdActiveRef.current = true;
    holdTimerRef.current = setTimeout(() => {
      holdActiveRef.current = false;
      setHoldHint(false);
      reset();
    }, holdMs);
  }, [holdMs, reset, status]);

  const onHoldEnd = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (holdActiveRef.current) {
      holdActiveRef.current = false;
      setHoldHint(true);
      setTimeout(() => setHoldHint(false), 2000);
    }
  }, []);

  // Tab-title mirror
  useEffect(() => {
    if (status === "running" && typeof document !== "undefined") {
      document.title = `${fmt(remaining)} · ${ui.tabTitleSuffix}`;
    }
  }, [remaining, status, ui.tabTitleSuffix]);

  // The remaining-time reminder fires once per run, at the moment the
  // countdown crosses the chosen mark. Quiet/muted keeps the chime silent;
  // the note on the display still shows.
  useEffect(() => {
    if (variant !== "exam" || remindAt <= 0) return;
    if (
      status === "running" &&
      !remindFiredRef.current &&
      remaining <= remindAt * 60 &&
      remaining > 0
    ) {
      remindFiredRef.current = true;
      setRemindNote(formatMessage(ui.remindLeft, { n: remindAt }));
      if (!muted && !quiet && volume > 0) {
        try {
          audioRef.current = audioRef.current ?? new AudioContext();
          const ctx = audioRef.current;
          if (ctx.state === "suspended") void ctx.resume();
          const t0 = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = 587;
          gain.gain.setValueAtTime(0.0001, t0);
          gain.gain.exponentialRampToValueAtTime(Math.max(0.02, volume / 100) * 0.6, t0 + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
          osc.connect(gain).connect(ctx.destination);
          osc.start(t0);
          osc.stop(t0 + 0.55);
        } catch {
          /* no audio available: the note on the display still shows */
        }
      }
    }
  }, [variant, remindAt, status, remaining, muted, quiet, volume, ui.remindLeft]);

  // Fullscreen: real fullscreen where the browser has it, webkit variant on
  // iPhone Safari, otherwise a CSS fullscreen overlay.
  const toggleFullscreen = useCallback(() => {
    const el = toolRef.current;
    if (!el) return;
    if (fakeFs) {
      setFakeFs(false);
      return;
    }
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    const anyEl = el as HTMLDivElement & {
      webkitRequestFullscreen?: () => void;
    };
    const doc = document as Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
    const isRealFs = () => !!(document.fullscreenElement || doc.webkitFullscreenElement);
    // iPhone Safari's webkitRequestFullscreen can silently do nothing, so
    // after any real attempt verify on the next frame that fullscreen
    // actually engaged; if it did not, take the CSS overlay path so the
    // Fullscreen promise always holds.
    const verify = () => {
      requestAnimationFrame(() => {
        if (!isRealFs()) setFakeFs(true);
      });
    };
    if (el.requestFullscreen) {
      el.requestFullscreen()
        .then(verify)
        .catch(() => setFakeFs(true));
    } else if (anyEl.webkitRequestFullscreen) {
      try {
        anyEl.webkitRequestFullscreen();
        verify();
      } catch {
        setFakeFs(true);
      }
    } else {
      setFakeFs(true);
    }
  }, [fakeFs]);

  useEffect(() => {
    const onFsChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      const on = !!(document.fullscreenElement || doc.webkitFullscreenElement);
      setFsReal(on);
      if (!on) setFakeFs(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && fakeFs) setFakeFs(false);
    };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("keydown", onKey);
    };
  }, [fakeFs]);

  // One atomic set for the example button: minutes and seconds must come from
  // the same moment. Two setPart calls in one handler would compute the second
  // call's duration from the first render's stale closure and push a wrong
  // total into reset() and the share link.
  const setBoth = (m: number, s: number) => {
    if (status === "running" || status === "paused") return;
    const mm = Math.max(0, Math.min(180, Math.floor(Number.isFinite(m) ? m : 0)));
    const ss = Math.max(0, Math.min(59, Math.floor(Number.isFinite(s) ? s : 0)));
    setMinutes(mm);
    setSeconds(ss);
    const d = mm * 60 + ss;
    if (d > 0) {
      setTotal(d);
      setRemaining(d);
      setStatus("ready");
    }
  };

  const setPart = (which: "m" | "s", raw: number) => {
    if (status === "running" || status === "paused") return;
    const max = which === "m" ? 180 : 59;
    const next = Math.max(0, Math.min(max, Number.isFinite(raw) ? Math.floor(raw) : 0));
    if (which === "m") setMinutes(next);
    else setSeconds(next);
    const dur = (which === "m" ? next : minutes) * 60 + (which === "s" ? next : seconds);
    if (dur > 0) {
      setTotal(dur);
      setRemaining(dur);
      setStatus("ready");
    }
  };

  const bump = (which: "m" | "s", delta: number) => {
    if (status === "running" || status === "paused") return;
    const max = which === "m" ? 180 : 59;
    const value = which === "m" ? minutes : seconds;
    const next = Math.max(0, Math.min(max, value + delta));
    if (which === "m") setMinutes(next);
    else setSeconds(next);
    const dur = (which === "m" ? next : minutes) * 60 + (which === "s" ? next : seconds);
    if (dur > 0) {
      setTotal(dur);
      setRemaining(dur);
      setStatus("ready");
    }
  };

  const usePreset = (min: number) => {
    if (status === "running" || status === "paused") return;
    setMinutes(min);
    setSeconds(0);
    setTotal(min * 60);
    setRemaining(min * 60);
    setStatus("ready");
  };

  const dur = minutes * 60 + seconds;
  // P17 warn-only: a length the timer can read is never refused. Below the
  // recommended range (or nothing set at all) the note says plainly what may
  // look off, what the timer will do and a better length to set, while Start
  // stays enabled — the visitor decides.
  const rangeWarn = status === "ready" ? (dur <= 0 ? "empty" : dur < 10 ? "short" : null) : null;
  const fraction = total > 0 ? remaining / total : 1;
  const digits = fmt(remaining);
  const soon = status === "running" && remaining <= 60 && remaining > 0;
  const dots = [
    { top: "18%", left: "22%", delay: "0s" },
    { top: "30%", left: "74%", delay: "1.1s" },
    { top: "64%", left: "16%", delay: "2s" },
    { top: "72%", left: "80%", delay: "0.6s" },
  ];

  const primaryLabel =
    status === "running" ? ui.pause : status === "paused" ? ui.resume : ui.start;

  return (
    <div
      ref={toolRef}
      className={"tool ss-tool" + (fakeFs ? " fake-fs" : "")}
      data-timer
      data-timer-panel
      data-capability={toolId}
      data-operation="start"
      data-tool={toolId}
      // The measurement kit's tool frame (lib/shipsite-steps.ts): idle -> working
      // reports task_start when the visitor starts the timer, working -> success
      // reports task_complete when it ends. Never reported on page load.
      data-state={status === "ready" ? "idle" : status === "running" && !live ? "working" : "success"}
      data-theme={theme}
      data-running={status === "running" ? "true" : "false"}
      aria-label={toolId === "theme-timer" ? "Themed classroom countdown timer" : "Classroom countdown timer"}
      role="region"
    >
      <div className="flash" aria-hidden="true" />
      <div className="presets" role="group" aria-label={ui.presets}>
        {(variant === "exam" ? EXAM_PRESETS : PRESETS).map((min) => (
          <button
            key={min}
            type="button"
            aria-pressed={status === "ready" && minutes === min && seconds === 0}
            data-active={status === "ready" && minutes === min && seconds === 0 ? "true" : undefined}
            onClick={() => usePreset(min)}
          >
            {formatMessage(ui.presetMinutes, { n: min })}
          </button>
        ))}
      </div>

      <div className="dial">
        <svg viewBox="0 0 280 280" aria-hidden="true">
          <circle className="track" cx="140" cy="140" r="120" />
          <circle
            className="fill"
            cx="140"
            cy="140"
            r="120"
            strokeDasharray={RING_C}
            strokeDashoffset={RING_C * (1 - fraction)}
          />
        </svg>
        <div className="scene" aria-hidden="true">
          {dots.map((d, i) => (
            <span key={i} className="scene-dot" style={{ top: d.top, left: d.left, animationDelay: d.delay }} />
          ))}
        </div>
        <div className="time" data-tool-output>
          <div className="timer-label" aria-live="off">{label}</div>
          <div className={"digits" + (status === "ended" ? " alert" : soon ? " soon" : "")} data-timer-output data-state={status}>
            {hideDigits && status !== "ended" ? "" : digits}
          </div>
          <div className="status" role="status" aria-live="polite">
            <span>{status === "ready" ? ui.statusReady : status === "running" ? ui.statusRunning : status === "paused" ? ui.statusPaused : ui.statusEnded}</span>
          </div>
        </div>
      </div>

      <div className="set">
        <div className="field">
          <label htmlFor="ct-minutes">{ui.minutes}</label>
          <div className="stepper">
            <button type="button" aria-label={ui.decreaseMinutes} onClick={() => bump("m", -1)}>−</button>
            <input
              id="ct-minutes"
              type="number"
              min={0}
              max={180}
              inputMode="numeric"
              data-tool-input="minutes"
              value={minutes}
              onChange={(e) => setPart("m", e.target.valueAsNumber)}
            />
            <button type="button" aria-label={ui.increaseMinutes} onClick={() => bump("m", 1)}>+</button>
          </div>
        </div>
        <div className="field">
          <label htmlFor="ct-seconds">{ui.seconds}</label>
          <div className="stepper">
            <button type="button" aria-label={ui.decreaseSeconds} onClick={() => bump("s", -1)}>−</button>
            <input
              id="ct-seconds"
              type="number"
              min={0}
              max={59}
              inputMode="numeric"
              data-tool-input="seconds"
              value={seconds}
              onChange={(e) => setPart("s", e.target.valueAsNumber)}
            />
            <button type="button" aria-label={ui.increaseSeconds} onClick={() => bump("s", 1)}>+</button>
          </div>
        </div>
      </div>

      {rangeWarn ? (
        <p className="range-note" role="status" data-tool-note>
          {rangeWarn === "empty" ? ui.rangeNoteEmpty : formatMessage(ui.rangeNoteShort, { n: dur })}
        </p>
      ) : null}

      <div className="run-row capability-actions">
        <button
          type="button"
          className="btn btn-primary"
          data-tool-primary
          data-jtbd-action="primary"
          data-live={status !== "ready" ? "true" : undefined}
          onClick={togglePause}
        >
          <span className="start-label">{ui.start}</span>
          <span className="pause-label">{primaryLabel}</span>
        </button>
        {/* P19 one-path first screen: nothing is running yet, so the only
            actions beside Start are the quiet preset links and Fullscreen.
            Stop appears the moment the timer runs, pauses or has ended —
            still reachable from where the timer was started. */}
        {status !== "ready" ? (
          <button
            type="button"
            className="btn btn-secondary stop-label"
            onPointerDown={onHoldStart}
            onPointerUp={onHoldEnd}
            onPointerLeave={onHoldEnd}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") onHoldStart();
            }}
            onKeyUp={(e) => {
              if (e.key === "Enter" || e.key === " ") onHoldEnd();
            }}
          >
            {ui.stop}
          </button>
        ) : null}
        <button type="button" className="btn btn-secondary" onClick={toggleFullscreen} aria-pressed={fakeFs || fsReal}>
          {fakeFs || fsReal ? ui.exitFullscreen : ui.fullscreen}
        </button>
      </div>

      <div className="tool-notes">
      <p className={"hold-note" + (holdHint ? " show" : "")}>{ui.holdHint}</p>
      {remindNote ? (
        <p className="range-note" role="status">{remindNote}</p>
      ) : null}
      {status === "ended" ? (
        <p className="end-note" role="status">{quiet ? ui.alarmPlayedSilent : ui.endNote}</p>
      ) : null}

      {/* P5/P19 one-path first screen: everything that is not the duration
          input and Start folds behind one "More options" panel. The example,
          the alarm volume with mute and the copy-link action stay one press
          away here, each with the data marks the acceptance samples press. */}
      <details className="settings" open={showSettings}>
        <summary onClick={(e) => { e.preventDefault(); setShowSettings((s) => !s); }}>{ui.settings}</summary>
        <div className="settings-body">
          <div className="vol">
            <label htmlFor="ct-vol">{ui.alarmVolume}</label>
            <input
              type="range"
              id="ct-vol"
              min={0}
              max={100}
              value={volume}
              disabled={muted || quiet}
              onChange={(e) => setVolume(Number(e.target.value))}
            />
            <output htmlFor="ct-vol">{volume}</output>
            <button type="button" className="quiet-link" onClick={() => setMuted((m) => !m)} aria-pressed={muted}>
              {muted ? ui.unmute : ui.mute}
            </button>
          </div>

          {/* The take-away artifact (PRD feature 9: export = the visitor copies
              the timer link): a link that restores this timer's minutes, seconds
              and theme. Reported to the site's own event record by trackEvent;
              the measurement kit's data-shipsite-export mark sees the same press
              and drops its own copy, so the step counts once. */}
          <p className="vol share-row">
            <button
              type="button"
              className="quiet-link"
              data-shipsite-export="link"
              onClick={() => {
                const params = new URLSearchParams();
                const m = Math.floor(total / 60);
                const s = total % 60;
                if (m) params.set("m", String(m));
                if (s) params.set("s", String(s));
                if (FREE_THEMES.some((t) => t.value === theme) && theme !== "classic") params.set("theme", theme);
                const qs = params.toString();
                const url = `${window.location.origin}${window.location.pathname}${qs ? `?${qs}` : ""}`;
                trackEvent("export", { format: "link", minutes: m, seconds: s });
                try {
                  void navigator.clipboard.writeText(url).then(() => {
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 2000);
                  }, () => undefined);
                } catch { /* private mode: the link is in the address bar anyway */ }
              }}
            >
              {copied ? ui.linkCopied : ui.copyLink}
            </button>
          </p>

          <p className="example-row">
            <button
              type="button"
              className="example-link"
              data-shipsite-example
              onClick={() => { setBoth(5, 0); setLabel("Reading circle"); }}
            >
              {ui.loadExample}
            </button>
            <span className="example-credit" data-shipsite-example-credit>{ui.exampleCredit}</span>
          </p>
          <div className="field">
            <label htmlFor="ct-label">{ui.labelOptional}</label>
            <input
              id="ct-label"
              type="text"
              placeholder={ui.labelPlaceholder}
              data-tool-input="label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
          </div>
          {showTheme && (
            <div className="field">
              <label htmlFor="ct-theme">{ui.theme}</label>
              <select
                id="ct-theme"
                data-tool-input="theme"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
              >
                {FREE_THEMES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
          )}
          <label>
            <input type="checkbox" checked={kidSafe} onChange={(e) => {
              setKidSafe(e.target.checked);
              try { window.localStorage.setItem("ct-kidsafe", e.target.checked ? "1" : "0"); } catch { /* private mode */ }
            }} />
            {ui.kidSafe}
          </label>
          {variant === "exam" && (
            <label>
              <input type="checkbox" checked={quiet} onChange={(e) => {
                // quiet mode is "no chime": checking it mutes, unchecking it
                // hands the alarm (and its volume control) back
                const q = e.target.checked;
                setQuiet(q);
                setMuted(q);
              }} />
              {ui.quietMode}
            </label>
          )}
          {variant === "exam" && (
            <div className="field">
              <label htmlFor="ct-remind">{ui.remindLabel}</label>
              <select
                id="ct-remind"
                data-tool-input="remind"
                value={remindAt}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setRemindAt(n);
                  setRemindNote("");
                  remindFiredRef.current = false;
                }}
              >
                <option value={0}>{ui.remindOff}</option>
                <option value={10}>{formatMessage(ui.remindAt, { n: 10 })}</option>
                <option value={5}>{formatMessage(ui.remindAt, { n: 5 })}</option>
              </select>
            </div>
          )}
          {variant === "sensory" && (
            <label>
              <input type="checkbox" checked={hideDigits} onChange={(e) => setHideDigits(e.target.checked)} />
              {ui.hideDigits}
            </label>
          )}
        </div>
      </details>
      </div>
    </div>
  );
}
