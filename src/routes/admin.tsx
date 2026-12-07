import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { FileUp, LogOut, ShieldCheck } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { PageSkeleton } from "@/components/app-shell";
import { SharedFileRow } from "@/components/subject-files";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import {
  authUserQuery,
  deleteSharedFile,
  isAdminQuery,
  sharedFilesQuery,
  uploadSharedFile,
  type SharedFile,
} from "@/lib/materials";
import {
  ATTACHMENT_ACCEPT,
  DEFAULT_SUBJECTS,
  KIND_LABELS,
  attachmentError,
  type AttachmentKind,
} from "@/lib/study";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "لوحة المطوّر — رفيق التفوق" },
      { name: "description", content: "صفحة خاصة بالمطوّر لإضافة الامتحانات وأوراق العمل." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

const providerButton =
  "flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border px-3 text-sm font-medium transition-opacity hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden";

function GoogleLogo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="size-[18px] shrink-0" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function SignIn() {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const signIn = async (provider: "google" | "lovable") => {
    setError(null);
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/admin` });
    if (result.error) {
      setError("تعذّر تسجيل الدخول. حاول مرة أخرى.");
      return;
    }
    if (result.redirected) return;
    await queryClient.invalidateQueries({ queryKey: authUserQuery.queryKey });
  };

  return (
    <div className="mx-auto max-w-sm rounded-3xl border bg-card p-6 text-center">
      <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
        <ShieldCheck className="size-6" aria-hidden />
      </span>
      <h1 className="mt-4 text-xl font-bold text-foreground">دخول المطوّر</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        هذه الصفحة للمطوّر فقط لإضافة الامتحانات وأوراق العمل التي يراها كل الطلاب.
      </p>
      <div className="mt-5 space-y-3">
        {/* Google's brand rules fix these colors, so they are not design tokens. */}
        <button
          type="button"
          onClick={() => signIn("google")}
          className={cn(
            providerButton,
            "border-[#747775] bg-[#FFFFFF] text-[#1F1F1F] dark:border-[#8E918F] dark:bg-[#131314] dark:text-[#E3E3E3]",
          )}
        >
          <GoogleLogo />
          المتابعة باستخدام Google
        </button>
        <button
          type="button"
          onClick={() => signIn("lovable")}
          className={cn(providerButton, "border-input bg-background text-foreground")}
        >
          <LovableMark className="size-[18px]" />
          المتابعة باستخدام Lovable
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function Uploader() {
  const queryClient = useQueryClient();
  const files = useQuery(sharedFilesQuery);
  const [subject, setSubject] = useState<string>(DEFAULT_SUBJECTS[0] ?? "");
  const [kind, setKind] = useState<AttachmentKind>("exam");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const names = Array.from(new Set([...DEFAULT_SUBJECTS, ...(files.data ?? []).map((f) => f.subject)]));
  const refresh = () => queryClient.invalidateQueries({ queryKey: sharedFilesQuery.queryKey });

  const onPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (picked.length === 0 || !subject.trim()) return;
    setBusy(true);
    setMessage(null);
    const problems: string[] = [];
    let saved = 0;
    for (const file of picked) {
      const problem = attachmentError(file.type, file.size);
      if (problem === "type") problems.push(`"${file.name}" ليس صورة ولا ملف PDF.`);
      else if (problem === "size") problems.push(`"${file.name}" أكبر من 20 ميجابايت.`);
      else {
        try {
          await uploadSharedFile(file, subject, kind);
          saved += 1;
        } catch {
          problems.push(`تعذّر رفع "${file.name}".`);
        }
      }
    }
    await refresh();
    setBusy(false);
    setMessage(
      problems.length
        ? { ok: false, text: problems.join(" ") }
        : { ok: true, text: `تمت إضافة ${saved} ملف إلى ${subject.trim()}.` },
    );
  };

  const onDelete = async (file: SharedFile) => {
    if (!window.confirm(`هل تريد حذف "${file.title}"؟ لن يراه الطلاب بعد ذلك.`)) return;
    try {
      await deleteSharedFile(file);
      setMessage(null);
    } catch {
      setMessage({ ok: false, text: `تعذّر حذف "${file.title}".` });
    }
    await refresh();
  };

  const chip = (active: boolean) =>
    cn(
      "rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden",
      active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-accent",
    );

  return (
    <>
      <section className="space-y-5 rounded-3xl border bg-card p-5">
        <div>
          <h2 className="text-base font-semibold text-foreground">١. اختر المادة</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {names.map((name) => (
              <button key={name} type="button" aria-pressed={subject === name} onClick={() => setSubject(name)} className={chip(subject === name)}>
                {name}
              </button>
            ))}
          </div>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            aria-label="اسم المادة"
            placeholder="أو اكتب اسم مادة أخرى"
            className="mt-3 h-11 w-full rounded-xl border border-input bg-background px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
          />
          <p className="mt-1 text-xs text-muted-foreground">تظهر الملفات للطالب داخل المادة التي تحمل الاسم نفسه.</p>
        </div>
        <div>
          <h2 className="text-base font-semibold text-foreground">٢. نوع الملف</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {(["exam", "worksheet"] as const).map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={chip(kind === k)}>
                {KIND_LABELS[k]}
              </button>
            ))}
          </div>
        </div>
        <label
          className={cn(
            "flex h-13 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-primary text-base font-semibold text-primary-foreground hover:opacity-90 has-focus-visible:ring-3 has-focus-visible:ring-ring",
            (busy || !subject.trim()) && "pointer-events-none opacity-60",
          )}
        >
          <FileUp className="size-5" aria-hidden />
          {busy ? "جارٍ الرفع…" : "إضافة صور أو ملفات PDF"}
          <input
            type="file"
            accept={ATTACHMENT_ACCEPT}
            multiple
            disabled={busy || !subject.trim()}
            onChange={onPick}
            className="sr-only"
            aria-label="إضافة صور أو ملفات PDF"
          />
        </label>
        {message && (
          <p role={message.ok ? "status" : "alert"} className={cn("text-sm", message.ok ? "text-primary" : "text-destructive")}>
            {message.text}
          </p>
        )}
      </section>

      <section className="rounded-3xl border bg-card p-5">
        <h2 className="text-base font-semibold text-foreground">الملفات المنشورة ({files.data?.length ?? 0})</h2>
        {files.data && files.data.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {files.data.map((file) => (
              <SharedFileRow key={file.id} file={file} showSubject onDelete={onDelete} />
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">لم تُضف أي ملفات بعد.</p>
        )}
      </section>
    </>
  );
}

function AdminPage() {
  const queryClient = useQueryClient();
  const user = useQuery(authUserQuery);
  const admin = useQuery({ ...isAdminQuery(user.data?.id ?? ""), enabled: Boolean(user.data) });

  if (user.isPending || (user.data && admin.isPending)) return <PageSkeleton />;
  if (!user.data) return <SignIn />;

  const signOut = async () => {
    await supabase.auth.signOut();
    queryClient.setQueryData(authUserQuery.queryKey, null);
    queryClient.removeQueries({ queryKey: ["is-admin"] });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-foreground">لوحة المطوّر</h1>
          <p dir="ltr" className="truncate text-end text-sm text-muted-foreground">
            {user.data.email}
          </p>
        </div>
        <button
          type="button"
          onClick={signOut}
          className="flex shrink-0 items-center gap-1.5 rounded-full bg-secondary px-3 py-2 text-sm font-medium text-secondary-foreground hover:bg-accent"
        >
          <LogOut className="size-4 rtl:rotate-180" aria-hidden />
          خروج
        </button>
      </div>

      {admin.data ? (
        <Uploader />
      ) : (
        <p role="alert" className="rounded-3xl border bg-card p-5 text-base leading-relaxed text-foreground">
          هذا الحساب لا يملك صلاحية إضافة الملفات. الإضافة متاحة لحساب المطوّر فقط.
        </p>
      )}
    </div>
  );
}
