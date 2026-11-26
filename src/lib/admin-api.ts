"use client";

export async function api(url: string, method: string, body?: unknown): Promise<unknown> {
  const res = await fetch(url, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    let message = res.statusText || `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data && typeof data.error === "string") message = data.error;
    } catch {
      // not json, keep statusText
    }
    throw new Error(message);
  }
  return res.json();
}

export const adminApi = {
  create: <T>(collection: string, body: unknown) => api(collection, "POST", body) as Promise<T>,
  update: <T>(collection: string, id: string, body: unknown) =>
    api(`${collection}/item?id=${encodeURIComponent(id)}`, "PUT", body) as Promise<T>,
  remove: (collection: string, id: string) =>
    api(`${collection}/item?id=${encodeURIComponent(id)}`, "DELETE") as Promise<{ success: boolean }>,
  saveSettings: (body: unknown) => api("/api/settings", "PUT", body) as Promise<unknown>,
};

export async function uploadImage(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body: fd });
  if (!res.ok) {
    let message = res.statusText || "Upload failed";
    try {
      const data = await res.json();
      if (data && typeof data.error === "string") message = data.error;
    } catch {
      // keep default
    }
    throw new Error(message);
  }
  const data = (await res.json()) as { url?: string };
  if (!data.url) throw new Error("Upload returned no url");
  return data.url;
}
