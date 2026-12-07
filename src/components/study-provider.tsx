import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  STORAGE_KEY,
  SUBJECT_COLORS,
  completeSession,
  defaultData,
  parseStoredData,
  pointsFor,
  type StudyData,
} from "@/lib/study";

export type TimerState = {
  mode: "focus" | "break";
  status: "idle" | "running" | "paused";
  focusMinutes: number;
  breakMinutes: number;
  subjectId: string | null;
  remainingSec: number;
  endAt: number | null;
};

export type Reward = { minutes: number; points: number };

type StudyContextValue = {
  ready: boolean;
  data: StudyData;
  setExamDate: (date: string) => void;
  addSubject: (name: string) => void;
  removeSubject: (subjectId: string) => void;
  addTask: (subjectId: string, title: string) => void;
  toggleTask: (subjectId: string, taskId: string) => void;
  removeTask: (subjectId: string, taskId: string) => void;
  timer: TimerState;
  reward: Reward | null;
  setFocusMinutes: (minutes: number) => void;
  setBreakMinutes: (minutes: number) => void;
  setTimerSubject: (subjectId: string | null) => void;
  startTimer: () => void;
  pauseTimer: () => void;
  resetTimer: () => void;
  skipBreak: () => void;
};

const StudyContext = createContext<StudyContextValue | null>(null);

function beep() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.8);
  } catch {
    // Sound is optional.
  }
}

export function StudyProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<StudyData>(defaultData);
  const [ready, setReady] = useState(false);
  const [reward, setReward] = useState<Reward | null>(null);
  const [timer, setTimer] = useState<TimerState>({
    mode: "focus",
    status: "idle",
    focusMinutes: 25,
    breakMinutes: 5,
    subjectId: null,
    remainingSec: 25 * 60,
    endAt: null,
  });
  const timerRef = useRef(timer);
  timerRef.current = timer;

  // Browser storage is read after hydration so server and client render the same first frame.
  useEffect(() => {
    setData(parseStoredData(window.localStorage.getItem(STORAGE_KEY)));
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data, ready]);

  const finish = useCallback(() => {
    const t = timerRef.current;
    beep();
    if (t.mode === "focus") {
      setData((d) => completeSession(d, t.focusMinutes, t.subjectId, new Date(), crypto.randomUUID()));
      setReward({ minutes: t.focusMinutes, points: pointsFor(t.focusMinutes) });
      setTimer({ ...t, mode: "break", status: "idle", endAt: null, remainingSec: t.breakMinutes * 60 });
    } else {
      setTimer({ ...t, mode: "focus", status: "idle", endAt: null, remainingSec: t.focusMinutes * 60 });
    }
  }, []);

  useEffect(() => {
    if (timer.status !== "running" || timer.endAt === null) return;
    const endAt = timer.endAt;
    const id = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      if (left > 0) {
        setTimer((t) => (t.remainingSec === left ? t : { ...t, remainingSec: left }));
        return;
      }
      window.clearInterval(id);
      finish();
    }, 250);
    return () => window.clearInterval(id);
  }, [timer.status, timer.endAt, finish]);

  const value = useMemo<StudyContextValue>(() => {
    const updateSubject = (subjectId: string, fn: (s: StudyData["subjects"][number]) => StudyData["subjects"][number]) =>
      setData((d) => ({ ...d, subjects: d.subjects.map((s) => (s.id === subjectId ? fn(s) : s)) }));

    return {
      ready,
      data,
      timer,
      reward,
      setExamDate: (examDate) => setData((d) => ({ ...d, examDate })),
      addSubject: (name) =>
        setData((d) => ({
          ...d,
          subjects: [
            ...d.subjects,
            { id: crypto.randomUUID(), name, color: (d.subjects.length % SUBJECT_COLORS) + 1, tasks: [] },
          ],
        })),
      removeSubject: (subjectId) => {
        setData((d) => ({ ...d, subjects: d.subjects.filter((s) => s.id !== subjectId) }));
        setTimer((t) => (t.subjectId === subjectId ? { ...t, subjectId: null } : t));
      },
      addTask: (subjectId, title) =>
        updateSubject(subjectId, (s) => ({
          ...s,
          tasks: [...s.tasks, { id: crypto.randomUUID(), title, done: false }],
        })),
      toggleTask: (subjectId, taskId) =>
        updateSubject(subjectId, (s) => ({
          ...s,
          tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
        })),
      removeTask: (subjectId, taskId) =>
        updateSubject(subjectId, (s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== taskId) })),
      setFocusMinutes: (minutes) =>
        setTimer((t) =>
          t.status !== "idle"
            ? t
            : { ...t, focusMinutes: minutes, remainingSec: t.mode === "focus" ? minutes * 60 : t.remainingSec },
        ),
      setBreakMinutes: (minutes) =>
        setTimer((t) =>
          t.status !== "idle"
            ? t
            : { ...t, breakMinutes: minutes, remainingSec: t.mode === "break" ? minutes * 60 : t.remainingSec },
        ),
      setTimerSubject: (subjectId) => setTimer((t) => (t.status === "idle" ? { ...t, subjectId } : t)),
      startTimer: () => {
        setReward(null);
        setTimer((t) => ({ ...t, status: "running", endAt: Date.now() + t.remainingSec * 1000 }));
      },
      pauseTimer: () => setTimer((t) => ({ ...t, status: "paused", endAt: null })),
      resetTimer: () =>
        setTimer((t) => ({
          ...t,
          status: "idle",
          endAt: null,
          remainingSec: (t.mode === "focus" ? t.focusMinutes : t.breakMinutes) * 60,
        })),
      skipBreak: () =>
        setTimer((t) => ({ ...t, mode: "focus", status: "idle", endAt: null, remainingSec: t.focusMinutes * 60 })),
    };
  }, [data, ready, timer, reward]);

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
}

export function useStudy(): StudyContextValue {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error("useStudy must be used inside StudyProvider");
  return ctx;
}
