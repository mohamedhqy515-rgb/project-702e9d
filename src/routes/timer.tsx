import { createFileRoute } from "@tanstack/react-router";
import { Coffee, Pause, Play, RotateCcw, SkipForward, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { PageSkeleton } from "@/components/app-shell";
import { useStudy } from "@/components/study-provider";
import { BREAK_OPTIONS, FOCUS_OPTIONS, formatClock } from "@/lib/study";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/timer")({
  head: () => ({
    meta: [
      { title: "مؤقت التركيز — رفيق التفوق" },
      { name: "description", content: "مؤقت بومودورو يسجّل دقائق مذاكرتك ويمنحك نقاطاً تحفيزية بعد كل جلسة." },
      { property: "og:title", content: "مؤقت التركيز — رفيق التفوق" },
      { property: "og:description", content: "مؤقت بومودورو يسجّل دقائق مذاكرتك ويمنحك نقاطاً تحفيزية بعد كل جلسة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TimerPage,
});

function Chip({
  active,
  disabled,
  onClick,
  children,
}: {
  active: boolean;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden disabled:opacity-60",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-foreground hover:bg-accent",
      )}
    >
      {children}
    </button>
  );
}

const RADIUS = 120;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function TimerPage() {
  const {
    ready,
    data,
    timer,
    reward,
    setFocusMinutes,
    setBreakMinutes,
    setTimerSubject,
    startTimer,
    pauseTimer,
    resetTimer,
    skipBreak,
  } = useStudy();

  if (!ready) return <PageSkeleton />;

  const locked = timer.status !== "idle";
  const isBreak = timer.mode === "break";
  const total = (isBreak ? timer.breakMinutes : timer.focusMinutes) * 60;
  const fraction = total > 0 ? timer.remainingSec / total : 0;
  const subjectName = data.subjects.find((s) => s.id === timer.subjectId)?.name ?? "مذاكرة عامة";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-foreground">مؤقت التركيز</h1>
        <p className="mt-1 text-sm text-muted-foreground">اختر مادتك ومدة الجلسة، ثم ركّز حتى النهاية.</p>
      </div>

      {reward && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-3xl bg-warm-soft p-4 text-foreground"
          data-testid="reward"
        >
          <Sparkles className="mt-0.5 size-5 shrink-0 text-warm" aria-hidden />
          <p className="text-base leading-relaxed">
            أحسنت! أُضيفت <strong>{reward.minutes} دقيقة</strong> إلى سجل مذاكرتك وحصلت على{" "}
            <strong>{reward.points} نقطة</strong>.
          </p>
        </div>
      )}

      <section className="rounded-3xl border bg-card p-5">
        <div className="relative mx-auto aspect-square w-full max-w-72">
          <svg viewBox="0 0 280 280" className="size-full -rotate-90" aria-hidden>
            <circle cx="140" cy="140" r={RADIUS} fill="none" strokeWidth="14" className="stroke-muted" />
            <circle
              cx="140"
              cy="140"
              r={RADIUS}
              fill="none"
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
              className={cn("transition-[stroke-dashoffset] duration-300", isBreak ? "stroke-warm" : "stroke-primary")}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
            <span className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              {isBreak && <Coffee className="size-4" aria-hidden />}
              {isBreak ? "وقت الراحة" : subjectName}
            </span>
            <span
              dir="ltr"
              role="timer"
              className="font-display text-6xl font-bold text-foreground tabular-nums"
              data-testid="clock"
            >
              {formatClock(timer.remainingSec)}
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {timer.status === "running" ? (
            <button
              type="button"
              onClick={pauseTimer}
              className="flex h-13 items-center gap-2 rounded-2xl bg-secondary px-7 text-base font-semibold text-secondary-foreground hover:bg-accent"
            >
              <Pause className="size-5" aria-hidden />
              إيقاف مؤقت
            </button>
          ) : (
            <button
              type="button"
              onClick={startTimer}
              className="flex h-13 items-center gap-2 rounded-2xl bg-primary px-7 text-base font-semibold text-primary-foreground hover:opacity-90"
            >
              <Play className="size-5" aria-hidden />
              {timer.status === "paused" ? "متابعة" : isBreak ? "ابدأ الراحة" : "ابدأ الجلسة"}
            </button>
          )}
          {locked && (
            <button
              type="button"
              onClick={resetTimer}
              className="flex h-13 items-center gap-2 rounded-2xl border px-5 text-base font-medium text-foreground hover:bg-accent"
            >
              <RotateCcw className="size-5" aria-hidden />
              إعادة
            </button>
          )}
          {isBreak && (
            <button
              type="button"
              onClick={skipBreak}
              className="flex h-13 items-center gap-2 rounded-2xl border px-5 text-base font-medium text-foreground hover:bg-accent"
            >
              <SkipForward className="size-5 rtl:rotate-180" aria-hidden />
              تخطي الراحة
            </button>
          )}
        </div>
      </section>

      <section className="space-y-5 rounded-3xl border bg-card p-5">
        <div>
          <h2 className="text-base font-semibold text-foreground">المادة الحالية</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <Chip active={timer.subjectId === null} disabled={locked} onClick={() => setTimerSubject(null)}>
              مذاكرة عامة
            </Chip>
            {data.subjects.map((s) => (
              <Chip key={s.id} active={timer.subjectId === s.id} disabled={locked} onClick={() => setTimerSubject(s.id)}>
                {s.name}
              </Chip>
            ))}
          </div>
        </div>
        <div>
          <h2 className="text-base font-semibold text-foreground">مدة الجلسة</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {FOCUS_OPTIONS.map((m) => (
              <Chip key={m} active={timer.focusMinutes === m} disabled={locked} onClick={() => setFocusMinutes(m)}>
                {m} دقيقة
              </Chip>
            ))}
          </div>
        </div>
        <div>
          <h2 className="text-base font-semibold text-foreground">وقت الراحة</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {BREAK_OPTIONS.map((m) => (
              <Chip key={m} active={timer.breakMinutes === m} disabled={locked} onClick={() => setBreakMinutes(m)}>
                {m} دقائق
              </Chip>
            ))}
          </div>
        </div>
        {locked && <p className="text-sm text-muted-foreground">يمكنك تغيير الإعدادات بعد إعادة المؤقت.</p>}
      </section>
    </div>
  );
}
