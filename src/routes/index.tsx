import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, Clock, Flame, Pencil, Quote, Star, Timer } from "lucide-react";
import { useState } from "react";
import { PageSkeleton } from "@/components/app-shell";
import { useStudy } from "@/components/study-provider";
import { computeStreak, dateKey, daysUntil, formatDuration, minutesOn, quoteForDay } from "@/lib/study";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "رفيق التفوق — الرئيسية" },
      { name: "description", content: "عدّاد الامتحانات، ساعات مذاكرتك اليوم، وسلسلة أيامك المتتالية في مكان واحد." },
      { property: "og:title", content: "رفيق التفوق — الرئيسية" },
      { property: "og:description", content: "عدّاد الامتحانات، ساعات مذاكرتك اليوم، وسلسلة أيامك المتتالية في مكان واحد." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { ready, data, setExamDate } = useStudy();
  const [editing, setEditing] = useState(false);

  if (!ready) return <PageSkeleton />;

  const now = new Date();
  const days = daysUntil(data.examDate, now);
  const todayMinutes = minutesOn(data.sessions, dateKey(now));
  const streak = computeStreak(data.sessions, now);

  return (
    <div className="space-y-4">
      <section className="relative isolate overflow-hidden rounded-3xl shadow-(--shadow-soft)" data-testid="cover">
        {/* The same picture, blurred, fills the banner behind the sharp copy. */}
        <img
          src="/icon-512.png"
          alt=""
          aria-hidden
          width={512}
          height={512}
          className="absolute inset-0 -z-10 size-full scale-150 object-cover blur-2xl"
        />
        <div className="flex items-center gap-4 p-4 sm:gap-6 sm:p-6">
          <img
            src="/icon-512.png"
            alt="صورة غلاف رفيق التفوق"
            width={512}
            height={512}
            fetchPriority="high"
            className="size-28 shrink-0 rounded-[1.75rem] shadow-lg sm:size-40"
          />
          <div className="min-w-0 text-primary-foreground">
            <h1 className="font-display text-2xl font-bold drop-shadow-sm sm:text-3xl">رفيق التفوق</h1>
            <p className="mt-1.5 text-sm leading-relaxed font-medium drop-shadow-sm sm:text-base">
              رفيقك في المذاكرة وتنظيم الوقت
            </p>
          </div>
        </div>
      </section>

      <section
        className="rounded-3xl p-5 text-primary-foreground shadow-(--shadow-soft)"
        style={{ background: "var(--gradient-primary)" }}
      >
        <div className="flex items-center gap-2 text-sm font-medium opacity-90">
          <Quote className="size-4" aria-hidden />
          عبارة اليوم
        </div>
        <p className="font-display mt-3 text-xl leading-relaxed font-semibold" data-testid="daily-quote">
          {quoteForDay(now)}
        </p>
      </section>

      <section className="rounded-3xl border bg-card p-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="flex min-w-0 items-center gap-2 text-sm font-medium text-muted-foreground">
            <CalendarDays className="size-4 shrink-0 text-primary" aria-hidden />
            <span>المتبقي على امتحانات الشهادة الثانوية</span>
          </div>
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="flex shrink-0 items-center gap-1 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground hover:bg-accent"
          >
            <Pencil className="size-3.5" aria-hidden />
            {editing ? "تم" : "تعديل"}
          </button>
        </div>
        <div className="mt-4 flex items-baseline gap-3">
          <span className="font-display text-6xl font-bold text-primary tabular-nums" data-testid="days-left">
            {days}
          </span>
          <span className="text-lg font-medium text-foreground">يوم</span>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          موعد الامتحانات:{" "}
          <span dir="ltr" className="font-medium text-foreground">
            {data.examDate}
          </span>
        </p>
        {editing && (
          <label className="mt-4 block text-sm font-medium text-foreground">
            تاريخ بداية الامتحانات
            <input
              type="date"
              value={data.examDate}
              onChange={(e) => e.target.value && setExamDate(e.target.value)}
              className="mt-2 block h-11 w-full rounded-xl border border-input bg-background px-3 text-base text-foreground focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
            />
          </label>
        )}
      </section>

      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border bg-card p-5">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <Clock className="size-5" aria-hidden />
          </span>
          <p className="font-display mt-3 text-2xl font-bold text-foreground" data-testid="today-study">
            {formatDuration(todayMinutes)}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">مذاكرة اليوم</p>
        </div>
        <div className="rounded-3xl border bg-card p-5">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-warm-soft text-warm">
            <Flame className="size-5" aria-hidden />
          </span>
          <p className="font-display mt-3 text-2xl font-bold text-foreground" data-testid="streak">
            {streak} <span className="text-base font-medium">يوم</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">سلسلة الأيام المتتالية</p>
        </div>
        <div className="col-span-2 rounded-3xl border bg-card p-5 sm:col-span-1">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-warm-soft text-warm">
            <Star className="size-5" aria-hidden />
          </span>
          <p className="font-display mt-3 text-2xl font-bold text-foreground" data-testid="points">
            {data.points} <span className="text-base font-medium">نقطة</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">نقاطك التحفيزية</p>
        </div>
      </section>

      <Link
        to="/timer"
        className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-primary text-base font-semibold text-primary-foreground transition-opacity hover:opacity-90"
      >
        <Timer className="size-5" aria-hidden />
        ابدأ جلسة تركيز الآن
      </Link>
    </div>
  );
}
