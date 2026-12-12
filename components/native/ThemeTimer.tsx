"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import type { UiStrings } from "../../lib/ui-strings";

// Tool "theme-timer": the same countdown set on an animated themed stage.
// Space, Ocean, Seasons or Holidays, chosen with the select; the digits,
// the depleting ring and the end alert behave exactly like the plain timer.
// The scenes are CSS drawn locally — nothing is fetched at run time.

const THEMES = [
  { value: "space", label: "Space" },
  { value: "ocean", label: "Ocean" },
  { value: "seasons", label: "Seasons" },
  { value: "holidays", label: "Holidays" },
] as const;
type Theme = (typeof THEMES)[number]["value"];
const THEME_LABEL = Object.fromEntries(THEMES.map((t) => [t.value, t.label])) as Record<Theme, string>;

// Scene ids are the lowercase spec values; callers may pass a display name
// ("Ocean"), so normalise before it reaches state.
function normalizeTheme(value?: string): Theme {
  const t = (value ?? "").toLowerCase();
  return THEMES.some((x) => x.value === t) ? (t as Theme) : "space";
}

const SCENE_DOTS: Array<{ left: string; top: string; delay: string }> = [
  { left: "8%", top: "18%", delay: "0s" },
  { left: "22%", top: "64%", delay: "1.4s" },
  { left: "37%", top: "24%", delay: "2.8s" },
  { left: "52%", top: "72%", delay: "0.7s" },
  { left: "66%", top: "30%", delay: "2.1s" },
  { left: "78%", top: "58%", delay: "3.4s" },
  { left: "90%", top: "14%", delay: "1.1s" },
];

function clampPart(value: number, max: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.min(Math.floor(value), max);
}

export default function ThemeTimer({
  ui,
  variant,
  initialTheme,
  initialMinutes,
  initialSeconds,
}: {
  ui: UiStrings;
  variant?: "stage" | "calm";
  initialTheme?: string;
  initialMinutes?: number;
  initialSeconds?: number;
}) {
  const [theme, setTheme] = useState<Theme>(normalizeTheme(initialTheme));
  const [minutes, setMinutes] = useState(initialMinutes ?? 0);
  const [seconds, setSeconds] = useState(initialSeconds ?? 30);
  const [remaining, setRemaining] = useState(30);
  const [running, setRunning] = useState(false);
  const [ended, setEnded] = useState(false);
  const [paused, setPaused] = useState(false);
  const [live, setLive] = useState(false);
  const deadlineRef = useRef<number | null>(null);
  const liveTimerRef = useRef<number | null>(null);
  const audioRef = useRef<AudioContext | null>(null);

  const total = minutes * 60 + seconds;

  // The live countdown display is the tool's result: the frame holds "working"
  // only while the run arms, then turns "success" once the live display is up.
  // Pause/resume and the end alert change nothing after, so one run counts once.
  function clearLive() {
    if (liveTimerRef.current) {
      window.clearTimeout(liveTimerRef.current);
      liveTimerRef.current = null;
    }
    setLive(false);
  }

  function armLive() {
    clearLive();
    liveTimerRef.current = window.setTimeout(() => {
      liveTimerRef.current = null;
      setLive(true);
    }, 800);
  }

  // Keep the display on the set duration until the run starts.
  useEffect(() => {
    if (!running) {
      setRemaining(total);
      setEnded(false);
      setPaused(false);
    }
  }, [total, running]);

  useEffect(() => {
    if (!running || paused || deadlineRef.current === null) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil(((deadlineRef.current ?? 0) - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) {
        clearLive();
        setRunning(false);
        setEnded(true);
        deadlineRef.current = null;
        playChime();
      }
    };
    const id = window.setInterval(tick, 250);
    tick();
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, paused]);

  function playChime() {
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      audioRef.current ??= new Ctor();
      const ctx = audioRef.current;
      void ctx.resume();
      const start = ctx.currentTime;
      [0, 0.22, 0.44].forEach((offset, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = index === 2 ? 880 : 660;
        gain.gain.setValueAtTime(0.0001, start + offset);
        gain.gain.exponentialRampToValueAtTime(0.4, start + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.2);
        osc.connect(gain).connect(ctx.destination);
        osc.start(start + offset);
        osc.stop(start + offset + 0.25);
      });
    } catch {
      // Sound is a courtesy; the visual alert always shows.
    }
  }

  const fraction = total > 0 ? remaining / total : 0;
  const circumference = 2 * Math.PI * 120;
  const display = useMemo(() => {
    const m = Math.floor(remaining / 60);
    const s = remaining % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }, [remaining]);

  function start() {
    if (total <= 0) return;
    setEnded(false);
    setPaused(false);
    deadlineRef.current = Date.now() + total * 1000;
    setRemaining(total);
    setRunning(true);
    armLive();
  }

  function togglePause() {
    if (!running) return;
    if (paused) {
      deadlineRef.current = Date.now() + remaining * 1000;
      setPaused(false);
    } else {
      deadlineRef.current = null;
      setPaused(true);
    }
  }

  function stop() {
    clearLive();
    setRunning(false);
    setPaused(false);
    setEnded(false);
    deadlineRef.current = null;
    setRemaining(total);
  }

  const status = ended
    ? ui.statusEnded
    : running
      ? paused
        ? ui.statusPaused
        : ui.statusRunning
      : ui.statusReady;

  return (
    <div className={"tool" + (variant === "calm" ? " calm" : "")} data-capability="theme-timer" data-operation="start" data-tool="theme-timer" data-running={running && !paused ? "true" : "false"} data-ended={ended ? "true" : "false"} data-state={ended ? "success" : running && !paused && !live ? "working" : running ? "success" : "idle"}>
      <div className="flash" aria-hidden="true" />
      <div className="field">
        <label htmlFor="tt-theme">{ui.theme}</label>
        <select
          id="tt-theme"
          data-theme-select
          data-tool-input="scene"
          value={theme}
          onChange={(event) => setTheme(event.target.value as Theme)}
        >
          {THEMES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      <div
        className="tt-stage"
        data-theme-stage
        data-theme={theme}
        role="img"
        aria-label={`${THEME_LABEL[theme]} themed countdown stage`}
      >
        <div className="scene" aria-hidden="true">
          {SCENE_DOTS.map((dot, index) => (
            <span
              key={index}
              className="scene-dot"
              style={{ left: dot.left, top: dot.top, animationDelay: dot.delay }}
            />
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
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - fraction)}
            />
          </svg>
          <div className="time" data-tool-output>
            <div className="timer-label" aria-live="off">{THEME_LABEL[theme]}</div>
            <div className={"digits" + (ended ? " alert" : remaining <= 10 && running ? " soon" : "")} data-timer-output data-state={ended ? "ended" : running && !paused ? "running" : "ready"}>
              {display}
            </div>
          </div>
        </div>
      </div>

      <p className="status" role="status">
        {status}
      </p>

      <div className="set">
        <div className="field">
          <label htmlFor="tt-minutes">{ui.minutes}</label>
          <input
            id="tt-minutes"
            type="number"
            min={0}
            max={99}
            data-theme-minutes
            data-tool-input="minutes"
            value={minutes}
            onChange={(event) => setMinutes(clampPart(event.target.valueAsNumber, 99))}
          />
        </div>
        <div className="field">
          <label htmlFor="tt-seconds">{ui.seconds}</label>
          <input
            id="tt-seconds"
            type="number"
            min={0}
            max={59}
            data-theme-seconds
            data-tool-input="seconds"
            value={seconds}
            onChange={(event) => setSeconds(clampPart(event.target.valueAsNumber, 59))}
          />
        </div>
      </div>

      <div className="tool-actions">
        <button
          type="button"
          className="btn btn-primary"
          data-theme-start
          data-tool-primary
          data-jtbd-action="start"
          data-ready={total > 0 && !running ? "true" : "false"}
          aria-disabled={total <= 0 && !running ? "true" : "false"}
          onClick={() => (running ? togglePause() : start())}
        >
          {running ? (paused ? ui.resume : ui.pause) : ui.start}
        </button>
        <button type="button" className="btn btn-secondary" onClick={stop} disabled={!running}>
          {ui.stop}
        </button>
      </div>
    </div>
  );
}
