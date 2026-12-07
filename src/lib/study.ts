// Pure study rules (progress, streak, countdown, rewards). No browser APIs here.

export type Task = { id: string; title: string; done: boolean };
export type AttachmentKind = "exam" | "worksheet";
export type Subject = { id: string; name: string; color: number; tasks: Task[] };
export type Session = { id: string; date: string; minutes: number; subjectId: string | null };
export type StudyData = {
  examDate: string;
  subjects: Subject[];
  sessions: Session[];
  points: number;
};

export const STORAGE_KEY = "rafeeq-altafawwuq:v1";
export const THEME_KEY = "rafeeq-altafawwuq:theme";
export const POINTS_PER_MINUTE = 1;
export const FOCUS_OPTIONS = [25, 45, 60] as const;
export const BREAK_OPTIONS = [5, 10, 15] as const;
export const SUBJECT_COLORS = 5;
export const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024;
export const ATTACHMENT_ACCEPT = "image/*,application/pdf";
export const KIND_LABELS: Record<AttachmentKind, string> = { exam: "امتحان", worksheet: "ورقة عمل" };

/** Only images and PDF files up to 20 MB can be attached. */
export function attachmentError(type: string, size: number): "type" | "size" | null {
  if (!type.startsWith("image/") && type !== "application/pdf") return "type";
  if (size > MAX_ATTACHMENT_BYTES) return "size";
  return null;
}

/** Shared files belong to a student's subject when the subject names match, ignoring extra spaces. */
export function sameSubject(a: string, b: string): boolean {
  const clean = (v: string) => v.trim().replace(/\s+/g, " ");
  return clean(a) === clean(b);
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} م.ب`;
  return `${Math.max(1, Math.round(bytes / 1024))} ك.ب`;
}

export const DEFAULT_SUBJECTS = [
  "الرياضيات",
  "الفيزياء",
  "الكيمياء",
  "الأحياء",
  "اللغة العربية",
  "اللغة الإنجليزية",
];

export const QUOTES = [
  "كل صفحة تذاكرها اليوم تقرّبك خطوة من حلمك.",
  "النجاح ليس صدفة، بل عادة يومية صغيرة تتكرر.",
  "ابدأ الآن، فالوقت المثالي لن يأتي أبداً.",
  "من جدّ وجد، ومن زرع حصد.",
  "لا تؤجل مذاكرة اليوم إلى الغد، فالغد له دروسه.",
  "التعب يزول، والإنجاز يبقى.",
  "ساعة تركيز حقيقية خير من يوم كامل من التشتت.",
  "أنت أقوى مما تظن، وأقرب إلى هدفك مما تتخيل.",
  "العلم يرفع صاحبه، فاجعل اليوم درجة جديدة في سلّمك.",
  "قليل دائم خير من كثير منقطع.",
  "ثق بنفسك، فقد تجاوزت ما هو أصعب من هذا.",
  "كل مسألة تحلّها اليوم هي درجة مضمونة في الامتحان.",
  "المتفوقون ليسوا أذكى، هم فقط لم يتوقفوا.",
  "اجعل من نفسك اليوم شخصاً تشكره غداً.",
];

export function defaultData(): StudyData {
  return {
    examDate: "2027-06-15",
    subjects: DEFAULT_SUBJECTS.map((name, i) => ({
      id: `default-${i + 1}`,
      name,
      color: (i % SUBJECT_COLORS) + 1,
      tasks: [],
    })),
    sessions: [],
    points: 0,
  };
}

export function parseStoredData(raw: string | null): StudyData {
  if (!raw) return defaultData();
  try {
    const value = JSON.parse(raw) as Partial<StudyData> | null;
    if (!value || !Array.isArray(value.subjects) || !Array.isArray(value.sessions)) {
      return defaultData();
    }
    return {
      examDate: typeof value.examDate === "string" ? value.examDate : defaultData().examDate,
      subjects: value.subjects,
      sessions: value.sessions,
      points: typeof value.points === "number" ? value.points : 0,
    };
  } catch {
    return defaultData();
  }
}

export function dateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Share of finished tasks, 0 to 100. A subject with no tasks is at 0. */
export function progressPercent(tasks: Task[]): number {
  if (tasks.length === 0) return 0;
  const done = tasks.filter((t) => t.done).length;
  return Math.round((done / tasks.length) * 100);
}

export function minutesOn(sessions: Session[], key: string): number {
  return sessions.filter((s) => s.date === key).reduce((sum, s) => sum + s.minutes, 0);
}

/** Consecutive study days ending today, or yesterday when today has no session yet. */
export function computeStreak(sessions: Session[], today: Date): number {
  const days = new Set(sessions.map((s) => s.date));
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!days.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** Whole days from today until the exam date (YYYY-MM-DD), never below 0. */
export function daysUntil(examDate: string, today: Date): number {
  const [y, m, d] = examDate.split("-").map(Number);
  if (!y || !m || !d) return 0;
  const exam = new Date(y, m - 1, d);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.max(0, Math.round((exam.getTime() - start.getTime()) / 86_400_000));
}

export function quoteForDay(today: Date): string {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const dayNumber = Math.floor(start.getTime() / 86_400_000);
  return QUOTES[((dayNumber % QUOTES.length) + QUOTES.length) % QUOTES.length] ?? "";
}

export function pointsFor(minutes: number): number {
  return minutes * POINTS_PER_MINUTE;
}

/** A finished focus session adds its minutes to the study log and awards points. */
export function completeSession(
  data: StudyData,
  minutes: number,
  subjectId: string | null,
  now: Date,
  id: string,
): StudyData {
  return {
    ...data,
    sessions: [...data.sessions, { id, date: dateKey(now), minutes, subjectId }],
    points: data.points + pointsFor(minutes),
  };
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h} س ${m} د`;
  if (h) return `${h} س`;
  return `${m} د`;
}

export function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
