import { describe, expect, it } from "vitest";
import {
  attachmentError,
  completeSession,
  computeStreak,
  daysUntil,
  defaultData,
  minutesOn,
  progressPercent,
  sameSubject,
  type Session,
} from "@/lib/study";

const session = (date: string, minutes = 25): Session => ({
  id: date + minutes,
  date,
  minutes,
  subjectId: null,
});

describe("study rules", () => {
  it("computes subject progress as the share of finished tasks", () => {
    expect(progressPercent([])).toBe(0);
    expect(
      progressPercent([
        { id: "1", title: "a", done: true },
        { id: "2", title: "b", done: false },
        { id: "3", title: "c", done: false },
        { id: "4", title: "d", done: true },
      ]),
    ).toBe(50);
  });

  it("counts consecutive study days and keeps the streak until a day is missed", () => {
    const today = new Date(2026, 11, 7);
    expect(computeStreak([], today)).toBe(0);
    expect(computeStreak([session("2026-12-07"), session("2026-12-06"), session("2026-12-05")], today)).toBe(3);
    expect(computeStreak([session("2026-12-06"), session("2026-12-05")], today)).toBe(2);
    expect(computeStreak([session("2026-12-05"), session("2026-12-04")], today)).toBe(0);
  });

  it("adds a finished session's minutes to today's log and awards points", () => {
    const now = new Date(2026, 11, 7, 20, 0);
    const after = completeSession(defaultData(), 45, "default-1", now, "x");
    expect(minutesOn(after.sessions, "2026-12-07")).toBe(45);
    expect(after.points).toBe(45);
    const again = completeSession(after, 25, null, now, "y");
    expect(minutesOn(again.sessions, "2026-12-07")).toBe(70);
    expect(again.points).toBe(70);
  });

  it("accepts only images and PDF files up to 20 MB", () => {
    expect(attachmentError("image/png", 1000)).toBeNull();
    expect(attachmentError("application/pdf", 20 * 1024 * 1024)).toBeNull();
    expect(attachmentError("application/zip", 1000)).toBe("type");
    expect(attachmentError("application/pdf", 20 * 1024 * 1024 + 1)).toBe("size");
  });

  it("matches shared files to a subject by name, ignoring extra spaces", () => {
    expect(sameSubject("الفيزياء", " الفيزياء ")).toBe(true);
    expect(sameSubject("اللغة  العربية", "اللغة العربية")).toBe(true);
    expect(sameSubject("الفيزياء", "الكيمياء")).toBe(false);
  });

  it("counts the days left until the exam and never goes negative", () => {
    const today = new Date(2026, 11, 7, 15, 0);
    expect(daysUntil("2026-12-17", today)).toBe(10);
    expect(daysUntil("2026-12-07", today)).toBe(0);
    expect(daysUntil("2026-01-01", today)).toBe(0);
  });
});
