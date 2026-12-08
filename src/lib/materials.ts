// Shared exams and worksheets: readable by every visitor, written only by the admin (enforced by database policies).
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { AttachmentKind } from "@/lib/study";

export const FILES_BUCKET = "subject-files";
// Offline copies: the last list goes to localStorage, the files to this cache (same name as in vite.config.ts).
const FILES_CACHE = "subject-files";
const LIST_KEY = "rafeeq-altafawwuq:shared-files";

export type SharedFile = {
  id: string;
  subject: string;
  kind: AttachmentKind;
  title: string;
  filePath: string;
  mimeType: string;
  sizeBytes: number;
  url: string | null;
};

/** Saves every file on the device so it opens without internet. Only runs once the offline worker is active. */
async function keepFilesOffline(files: SharedFile[]): Promise<void> {
  if (typeof caches === "undefined" || !navigator.serviceWorker?.controller) return;
  const cache = await caches.open(FILES_CACHE);
  for (const file of files) {
    if (!file.url || (await cache.match(file.url, { ignoreSearch: true }))) continue;
    try {
      const response = await fetch(file.url);
      if (response.ok) await cache.put(file.url, response);
    } catch {
      // Left for the next visit with a connection.
    }
  }
}

/** A local link to the saved copy of a file, or null when it was never saved on this device. */
export async function savedFileUrl(url: string): Promise<string | null> {
  if (typeof caches === "undefined") return null;
  const cache = await caches.open(FILES_CACHE);
  const saved = await cache.match(url, { ignoreSearch: true });
  if (!saved || saved.type === "opaque") return null;
  return URL.createObjectURL(await saved.blob());
}

function readSavedList(): SharedFile[] | null {
  try {
    const raw = window.localStorage.getItem(LIST_KEY);
    return raw ? (JSON.parse(raw) as SharedFile[]) : null;
  } catch {
    return null;
  }
}

export const sharedFilesQuery = queryOptions({
  queryKey: ["subject-files"],
  staleTime: 30 * 60_000,
  // Runs offline too, so the saved list can be shown instead of waiting for a connection.
  networkMode: "always",
  queryFn: async (): Promise<SharedFile[]> => {
    try {
      const files = await fetchSharedFiles();
      try {
        window.localStorage.setItem(LIST_KEY, JSON.stringify(files));
      } catch {
        // Storage full or blocked: the list still shows online.
      }
      void keepFilesOffline(files);
      return files;
    } catch (error) {
      const saved = readSavedList();
      if (saved) return saved;
      throw error;
    }
  },
});

async function fetchSharedFiles(): Promise<SharedFile[]> {
  const { data, error } = await supabase
    .from("subject_files")
    .select("id, subject, kind, title, file_path, mime_type, size_bytes")
    .order("created_at", { ascending: false });
  if (error) throw error;

  const urls = new Map<string, string>();
  if (data.length > 0) {
    // The bucket is private, so files are opened through links that expire after six hours.
    const signed = await supabase.storage
      .from(FILES_BUCKET)
      .createSignedUrls(
        data.map((row) => row.file_path),
        6 * 60 * 60,
      );
    if (signed.error) throw signed.error;
    for (const item of signed.data) {
      if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
    }
  }

  return data.map((row) => ({
    id: row.id,
    subject: row.subject,
    kind: row.kind === "exam" ? "exam" : "worksheet",
    title: row.title,
    filePath: row.file_path,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    url: urls.get(row.file_path) ?? null,
  }));
}

export const authUserQuery = queryOptions({
  queryKey: ["auth-user"],
  queryFn: async () => {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    return user ? { id: user.id, email: user.email ?? "" } : null;
  },
});

export const isAdminQuery = (userId: string) =>
  queryOptions({
    queryKey: ["is-admin", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
      if (error) throw error;
      return data === true;
    },
  });

export async function uploadSharedFile(file: File, subject: string, kind: AttachmentKind): Promise<void> {
  const ext = file.type === "application/pdf" ? "pdf" : (file.type.split("/")[1] ?? "img").replace(/[^a-z0-9]/gi, "");
  const path = `${crypto.randomUUID()}.${ext}`;
  const upload = await supabase.storage.from(FILES_BUCKET).upload(path, file, { contentType: file.type });
  if (upload.error) throw upload.error;
  const { error } = await supabase.from("subject_files").insert({
    subject: subject.trim().replace(/\s+/g, " "),
    kind,
    title: file.name.replace(/\.[^.]+$/, "") || file.name,
    file_path: path,
    mime_type: file.type,
    size_bytes: file.size,
  });
  if (error) {
    await supabase.storage.from(FILES_BUCKET).remove([path]);
    throw error;
  }
}

export async function deleteSharedFile(file: SharedFile): Promise<void> {
  const { error } = await supabase.from("subject_files").delete().eq("id", file.id);
  if (error) throw error;
  await supabase.storage.from(FILES_BUCKET).remove([file.filePath]);
}
