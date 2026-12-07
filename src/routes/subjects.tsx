import { createFileRoute } from "@tanstack/react-router";
import { Check, ChevronDown, Plus, Trash2, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { PageSkeleton } from "@/components/app-shell";
import { SubjectFiles } from "@/components/subject-files";
import { useStudy } from "@/components/study-provider";
import { progressPercent, type Subject } from "@/lib/study";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/subjects")({
  head: () => ({
    meta: [
      { title: "المواد والمهام — رفيق التفوق" },
      { name: "description", content: "أضف موادك الدراسية ودروسك، وتابع نسبة إنجازك في كل مادة." },
      { property: "og:title", content: "المواد والمهام — رفيق التفوق" },
      { property: "og:description", content: "أضف موادك الدراسية ودروسك، وتابع نسبة إنجازك في كل مادة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SubjectsPage,
});

const inputClass =
  "h-11 min-w-0 flex-1 rounded-xl border border-input bg-background px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden";

function SubjectCard({ subject }: { subject: Subject }) {
  const { addTask, toggleTask, removeTask, removeSubject } = useStudy();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const percent = progressPercent(subject.tasks);
  const done = subject.tasks.filter((t) => t.done).length;
  const color = `var(--chart-${subject.color})`;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = title.trim();
    if (!value) return;
    addTask(subject.id, value);
    setTitle("");
  };

  return (
    <li className="rounded-3xl border bg-card" data-testid="subject-card">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="block w-full rounded-3xl p-5 text-start focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
      >
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden />
            <h2 className="truncate text-lg font-semibold text-foreground">{subject.name}</h2>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="font-display text-lg font-bold text-foreground tabular-nums">{percent}%</span>
            <ChevronDown
              className={cn("size-5 text-muted-foreground transition-transform", open && "rotate-180")}
              aria-hidden
            />
          </div>
        </div>
        <div
          className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`نسبة التقدم في ${subject.name}`}
        >
          <div
            className="h-full rounded-full transition-[width] duration-500"
            style={{ width: `${percent}%`, backgroundColor: color }}
          />
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {subject.tasks.length === 0 ? "لا توجد مهام بعد" : `أنجزت ${done} من ${subject.tasks.length}`}
        </p>
      </button>

      {open && (
        <div className="border-t px-5 pt-4 pb-5">
          <ul className="space-y-2">
            {subject.tasks.map((task) => (
              <li
                key={task.id}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-secondary/60 px-3 py-2.5"
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={task.done}
                  aria-label={`تم إنجاز: ${task.title}`}
                  onClick={() => toggleTask(subject.id, task.id)}
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full border-2 transition-colors focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden",
                    task.done
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-muted-foreground/50 bg-background",
                  )}
                >
                  {task.done && <Check className="size-4" aria-hidden />}
                </button>
                <span
                  className={cn(
                    "min-w-0 text-base break-words text-foreground",
                    task.done && "text-muted-foreground line-through",
                  )}
                >
                  {task.title}
                </span>
                <button
                  type="button"
                  aria-label={`حذف المهمة: ${task.title}`}
                  onClick={() => removeTask(subject.id, task.id)}
                  className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-destructive"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>

          <form onSubmit={submit} className="mt-3 flex gap-2">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="أضف درساً أو مهمة"
              aria-label={`مهمة جديدة في ${subject.name}`}
              className={inputClass}
            />
            <button
              type="submit"
              aria-label={`إضافة مهمة إلى ${subject.name}`}
              className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground hover:opacity-90"
            >
              <Plus className="size-5" aria-hidden />
            </button>
          </form>

          <SubjectFiles subject={subject} />

          <button
            type="button"
            onClick={() => {
              if (window.confirm(`هل تريد حذف مادة "${subject.name}" وكل مهامها؟`)) removeSubject(subject.id);
            }}
            className="mt-4 flex items-center gap-1.5 text-sm font-medium text-destructive hover:underline"
          >
            <Trash2 className="size-4" aria-hidden />
            حذف المادة
          </button>
        </div>
      )}
    </li>
  );
}

function SubjectsPage() {
  const { ready, data, addSubject } = useStudy();
  const [name, setName] = useState("");

  if (!ready) return <PageSkeleton />;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = name.trim();
    if (!value) return;
    addSubject(value);
    setName("");
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-foreground">المواد والمهام</h1>
        <p className="mt-1 text-sm text-muted-foreground">اضغط على أي مادة لإضافة دروسها ومتابعة إنجازك.</p>
      </div>

      <form onSubmit={submit} className="flex gap-2 rounded-3xl border bg-card p-3">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="اسم مادة جديدة"
          aria-label="اسم مادة جديدة"
          className={inputClass}
        />
        <button
          type="submit"
          className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          <Plus className="size-4" aria-hidden />
          إضافة مادة
        </button>
      </form>

      {data.subjects.length === 0 ? (
        <p className="rounded-3xl border border-dashed p-8 text-center text-muted-foreground">
          لم تضف أي مادة بعد. ابدأ بإضافة أول مادة من الأعلى.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 sm:items-start">
          {data.subjects.map((subject) => (
            <SubjectCard key={subject.id} subject={subject} />
          ))}
        </ul>
      )}
    </div>
  );
}
