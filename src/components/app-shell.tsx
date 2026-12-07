import { Link } from "@tanstack/react-router";
import { BookOpenCheck, Code2, GraduationCap, Home, Moon, Sun, Timer } from "lucide-react";
import { useEffect, useState } from "react";
import { THEME_KEY } from "@/lib/study";

function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    window.localStorage.setItem(THEME_KEY, next ? "dark" : "light");
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "التبديل إلى الوضع النهاري" : "التبديل إلى الوضع الليلي"}
      className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
    >
      {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </button>
  );
}

export function AppHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto grid h-16 w-full max-w-3xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <GraduationCap className="size-6" />
          </span>
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
            <span className="font-display truncate text-lg font-bold text-foreground">رفيق التفوق</span>
            <Link
              to="/admin"
              className="flex items-center gap-1 rounded-md text-[11px] font-medium text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
            >
              <Code2 className="size-3.5 text-primary" aria-hidden />
              تطوير: محمد
            </Link>
          </div>
        </div>
        <ThemeToggle />
      </div>
    </header>
  );
}

const tabClass =
  "flex flex-1 flex-col items-center gap-1 rounded-2xl px-2 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground data-[status=active]:bg-primary-soft data-[status=active]:text-primary focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden";

export function BottomNav() {
  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
    >
      <div className="mx-auto flex w-full max-w-3xl gap-2 px-3 py-2">
        <Link to="/" activeOptions={{ exact: true }} className={tabClass}>
          <Home className="size-5" />
          الرئيسية
        </Link>
        <Link to="/subjects" className={tabClass}>
          <BookOpenCheck className="size-5" />
          المواد والمهام
        </Link>
        <Link to="/timer" className={tabClass}>
          <Timer className="size-5" />
          مؤقت التركيز
        </Link>
      </div>
    </nav>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      <div className="h-32 animate-pulse rounded-3xl bg-muted" />
      <div className="h-44 animate-pulse rounded-3xl bg-muted" />
      <div className="h-28 animate-pulse rounded-3xl bg-muted" />
    </div>
  );
}
