import { useQuery } from "@tanstack/react-query";
import { FileText, ImageIcon, Trash2, X } from "lucide-react";
import { useState, type MouseEvent } from "react";
import { savedFileUrl, sharedFilesQuery, type SharedFile } from "@/lib/materials";
import { KIND_LABELS, formatBytes, sameSubject, type Subject } from "@/lib/study";

const openClass =
  "grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl text-start focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden";

export function SharedFileRow({
  file,
  showSubject = false,
  onDelete,
}: {
  file: SharedFile;
  showSubject?: boolean;
  onDelete?: (file: SharedFile) => void;
}) {
  const [viewing, setViewing] = useState(false);
  const isImage = file.mimeType.startsWith("image/");

  // Without internet the link cannot be reached, so open the copy saved on this device instead.
  const openSaved = async (e: MouseEvent) => {
    if (navigator.onLine || !file.url) return;
    e.preventDefault();
    const local = await savedFileUrl(file.url);
    if (!local) {
      window.alert("هذا الملف غير محفوظ على جهازك بعد. افتحه مرة واحدة والإنترنت متصل.");
      return;
    }
    if (!window.open(local, "_blank")) window.location.href = local;
  };

  const body = (
    <>
      <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-background text-primary">
        {isImage && file.url ? (
          <img src={file.url} alt="" loading="lazy" className="size-full object-cover" />
        ) : isImage ? (
          <ImageIcon className="size-5" aria-hidden />
        ) : (
          <FileText className="size-5" aria-hidden />
        )}
      </span>
      <span className="min-w-0">
        <span dir="auto" className="block truncate text-sm font-medium text-foreground">
          {file.title}
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span className="rounded-full bg-primary-soft px-2 py-0.5 font-medium text-primary">
            {KIND_LABELS[file.kind]}
          </span>
          {showSubject && <span className="font-medium text-foreground">{file.subject}</span>}
          <span>
            {isImage ? "صورة" : "PDF"} · {formatBytes(file.sizeBytes)}
          </span>
        </span>
      </span>
    </>
  );

  return (
    <li
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-2xl bg-secondary/60 p-2"
      data-testid="file-row"
    >
      {isImage ? (
        <button type="button" onClick={() => setViewing(true)} aria-label={`فتح ${file.title}`} className={openClass}>
          {body}
        </button>
      ) : (
        <a
          href={file.url ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
          onClick={openSaved}
          aria-label={`فتح ${file.title}`}
          className={openClass}
        >
          {body}
        </a>
      )}
      {onDelete && (
        <button
          type="button"
          aria-label={`حذف الملف: ${file.title}`}
          onClick={() => onDelete(file)}
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-destructive"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      )}

      {viewing && file.url && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={file.title}
          onClick={() => setViewing(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/85 p-4 dark:bg-background/90"
        >
          <img src={file.url} alt={file.title} className="max-h-full max-w-full rounded-2xl object-contain" />
          <button
            type="button"
            aria-label="إغلاق الصورة"
            onClick={() => setViewing(false)}
            className="absolute end-4 top-4 flex size-11 items-center justify-center rounded-full bg-card text-foreground shadow-lg"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
      )}
    </li>
  );
}

/** The exams and worksheets the developer published for this subject. Students can only view them. */
export function SubjectFiles({ subject }: { subject: Subject }) {
  const { data, isPending, isError } = useQuery(sharedFilesQuery);
  const files = (data ?? []).filter((f) => sameSubject(f.subject, subject.name));

  return (
    <section className="mt-5 border-t pt-4" aria-label={`امتحانات وأوراق عمل ${subject.name}`}>
      <h3 className="text-base font-semibold text-foreground">الامتحانات وأوراق العمل</h3>
      {isPending ? (
        <div className="mt-3 h-16 animate-pulse rounded-2xl bg-muted" aria-hidden />
      ) : isError ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          تعذّر تحميل الملفات. تأكد من اتصالك بالإنترنت ثم أعد المحاولة.
        </p>
      ) : files.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">لا توجد ملفات لهذه المادة بعد.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {files.map((file) => (
            <SharedFileRow key={file.id} file={file} />
          ))}
        </ul>
      )}
    </section>
  );
}
