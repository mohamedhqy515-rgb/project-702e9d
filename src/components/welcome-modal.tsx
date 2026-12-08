import { GraduationCap } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const SEEN_KEY = "rafeeq-altafawwuq:welcomed";

/** Greets the student once each time the app is opened. */
export function WelcomeModal() {
  const [open, setOpen] = useState(false);
  const startRef = useRef<HTMLButtonElement>(null);

  // Read after hydration: the server cannot know whether this visit was already greeted.
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(SEEN_KEY) === "1") return;
    } catch {
      // Storage blocked: still greet.
    }
    setOpen(true);
  }, []);

  useEffect(() => {
    if (open) startRef.current?.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    try {
      window.sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // Nothing to remember without storage.
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
      onKeyDown={(e) => e.key === "Escape" && close()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/60 p-4 backdrop-blur-sm dark:bg-background/80"
    >
      <div className="animate-in fade-in zoom-in-95 w-full max-w-sm rounded-3xl border bg-card p-6 text-center shadow-(--shadow-soft) duration-300">
        <span
          className="mx-auto flex size-16 items-center justify-center rounded-3xl text-primary-foreground"
          style={{ background: "var(--gradient-primary)" }}
        >
          <GraduationCap className="size-8" aria-hidden />
        </span>
        <h2 id="welcome-title" className="font-display mt-5 text-3xl leading-snug font-bold text-foreground">
          مرحب بيك يا طالب
        </h2>
        <button
          ref={startRef}
          type="button"
          onClick={close}
          className="mt-6 flex h-13 w-full items-center justify-center rounded-2xl bg-primary text-lg font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
        >
          ابدأ المذاكرة
        </button>
      </div>
    </div>
  );
}
