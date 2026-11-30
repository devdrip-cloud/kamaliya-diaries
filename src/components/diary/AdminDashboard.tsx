"use client";

import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  FileJson,
  Flower2,
  Loader2,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Printer,
  Sparkles,
  Star,
  Trash2,
  Upload,
} from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import {
  useEntries,
  useGallery,
  useGuestbookAdmin,
  useIsAuthed,
  useLetters,
  useMemories,
  useMoments,
  useRefreshAll,
  useSettings,
  useSongs,
  useStats,
} from "@/lib/data-hooks";
import { downloadJsonBackup, printDiaryBook } from "@/lib/export";
import { THEMES, type ThemeId, isThemeId, applyTheme } from "@/lib/themes";
import { adminApi, uploadImage } from "@/lib/admin-api";
import {
  LETTER_KINDS,
  MOODS,
  type DiaryEntry,
  type GalleryImage,
  type GuestbookMessage,
  type Letter,
  type Memory,
  type Moment,
  type SectionTabId,
  type Song,
} from "@/lib/client-types";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "diary", label: "Diary" },
  { id: "memories", label: "Memories" },
  { id: "moments", label: "Moments" },
  { id: "gallery", label: "Gallery" },
  { id: "letters", label: "Letters" },
  { id: "playlist", label: "Playlist" },
  { id: "guestbook", label: "Guestbook" },
  { id: "appearance", label: "Appearance" },
];

const STICKER_CHOICES = ["🌸", "💗", "🦋", "🌧️", "✨", "🌷", "☁️", "🌙", "🍰"];

const SECTION_KEYS = ["diary", "memories", "moments", "gallery", "letters", "playlist", "guestbook", "about"];

const SECTION_HINTS: Record<string, string> = {
  diary: "Show the diary section",
  memories: "Show the memories wall",
  moments: "Show little moments",
  gallery: "Show the photo gallery",
  letters: "Show public letters",
  playlist: "Show the soundtrack",
  guestbook: "Show the warm petals wall",
  about: "Show the about me page",
};

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function dateInput(iso: string | null | undefined): string {
  if (!iso) return todayStr();
  const d = new Date(iso);
  return isNaN(d.getTime()) ? todayStr() : d.toISOString().slice(0, 10);
}

function toIso(dateStr: string): string {
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : "Something went wrong";
}

function parseStickers(raw: string): string[] {
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function parseSections(cfg: string | null | undefined): Record<string, boolean> {
  const def: Record<string, boolean> = {};
  SECTION_KEYS.forEach((k) => {
    def[k] = true;
  });
  if (!cfg) return def;
  try {
    const parsed = JSON.parse(cfg) as Record<string, unknown>;
    SECTION_KEYS.forEach((k) => {
      if (typeof parsed[k] === "boolean") def[k] = parsed[k] as boolean;
    });
  } catch {
    return def;
  }
  return def;
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-line bg-sheet/50 py-10 text-center font-cormorant text-lg text-ink/50">
      {children}
    </div>
  );
}

function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-2xl bg-blush/60" />
      ))}
    </div>
  );
}

function FormPanel({
  title,
  children,
  onSave,
  onCancel,
  saving,
  saveLabel,
}: {
  title: string;
  children: ReactNode;
  onSave: () => void;
  onCancel: () => void;
  saving: boolean;
  saveLabel?: string;
}) {
  return (
    <div className="space-y-4 rounded-3xl border border-line bg-sheet/80 p-5 shadow-sm">
      <h3 className="font-serif-display text-lg text-ink">{title}</h3>
      {children}
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={onCancel}
          className="rounded-full text-ink/70 hover:bg-blush"
        >
          Cancel
        </Button>
        <Button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="rounded-full bg-brand text-on-brand hover:bg-brand/85"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {saveLabel ?? "Save"}
        </Button>
      </div>
    </div>
  );
}

function UploadButton({
  onUploaded,
  label = "Upload image",
}: {
  onUploaded: (url: string) => void;
  label?: string;
}) {
  const { toast } = useToast();
  const ref = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);

  async function onChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const url = await uploadImage(file);
      onUploaded(url);
    } catch (err) {
      toast({ title: "Upload failed", description: errMsg(err), variant: "destructive" });
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  }

  return (
    <>
      <input
        ref={ref}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={onChange}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={busy}
        onClick={() => ref.current?.click()}
        className="rounded-full border-line text-ink hover:bg-blush/60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
        {label}
      </Button>
    </>
  );
}

function DeleteButton({
  collection,
  id,
  label,
  onDone,
}: {
  collection: string;
  id: string;
  label: string;
  onDone: () => void;
}) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  async function doDelete() {
    setBusy(true);
    try {
      await adminApi.remove(collection, id);
      toast({ title: `${label} deleted` });
      onDone();
    } catch (err) {
      toast({ title: "Delete failed", description: errMsg(err), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          disabled={busy}
          aria-label={`Delete ${label.toLowerCase()}`}
          className="text-[#c05a6a] hover:bg-blush"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="rounded-3xl border-line bg-cream">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-serif-display text-ink">
            Delete this {label.toLowerCase()}?
          </AlertDialogTitle>
          <AlertDialogDescription className="font-cormorant text-base text-ink/70">
            Once it is gone, it cannot be brought back.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-full border-line text-ink">
            Keep it
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={doDelete}
            className="rounded-full bg-[#c05a6a] text-white hover:bg-[#c05a6a]/85"
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function StatusBadges({ status, visibility }: { status: string; visibility: string }) {
  return (
    <>
      {status === "draft" ? (
        <Badge className="rounded-full bg-lav text-ink">Draft</Badge>
      ) : null}
      {visibility === "private" ? (
        <Badge className="rounded-full bg-blush text-ink">Private</Badge>
      ) : null}
      {visibility === "unlisted" ? (
        <Badge
          variant="outline"
          className="rounded-full border-line text-ink/70"
        >
          Unlisted
        </Badge>
      ) : null}
    </>
  );
}

export default function AdminDashboard({
  open,
  onClose,
  onAuthChange,
  initialTab,
  openCreate,
}: {
  open: boolean;
  onClose: () => void;
  onAuthChange: () => void;
  /** Tab to activate when opening (used by the quick-action FAB). */
  initialTab?: SectionTabId;
  /** Open the creation form right away (used by the quick-action FAB). */
  openCreate?: boolean;
}) {
  const { authed, refetch, isLoading } = useIsAuthed();

  return (
    <Dialog open={open} onOpenChange={(v) => (!v ? onClose() : undefined)}>
      <DialogContent className="flex max-w-6xl w-[95vw] flex-col overflow-hidden rounded-3xl border-line bg-cream p-0 h-[90vh]">
        <DialogTitle className="sr-only">Admin dashboard</DialogTitle>
        <DialogDescription className="sr-only">
          Manage every part of Kamaliya&apos;s world.
        </DialogDescription>
        {isLoading ? (
          <div className="flex flex-1 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-brand" />
          </div>
        ) : authed ? (
          <DashboardShell
            refetchAuth={refetch}
            onAuthChange={onAuthChange}
            initialTab={initialTab}
            openCreate={openCreate}
          />
        ) : (
          <LoginGate refetchAuth={refetch} onAuthChange={onAuthChange} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function LoginGate({
  refetchAuth,
  onAuthChange,
}: {
  refetchAuth: () => Promise<unknown>;
  onAuthChange: () => void;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!password || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error || "That password did not work. Try again.");
        return;
      }
      await refetchAuth();
      onAuthChange();
    } catch {
      setError("Network hiccup — please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-5 rounded-3xl border border-line bg-sheet/80 p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blush">
          <Lock className="h-6 w-6 text-brand" />
        </div>
        <h2 className="font-serif-display text-2xl text-ink">Owner&apos;s Desk</h2>
        <p className="font-cormorant text-base text-ink/60">
          Enter your secret password to manage Kamaliya&apos;s world.
        </p>
        <Input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
          placeholder="Secret password"
          aria-label="Password"
          className="rounded-full border-line bg-sheet text-center text-ink"
        />
        {error ? <p className="text-sm text-[#c05a6a]">{error}</p> : null}
        <Button
          onClick={submit}
          disabled={busy || !password}
          className="w-full rounded-full bg-brand text-on-brand hover:bg-brand/85"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Unlock
        </Button>
      </div>
    </div>
  );
}

function DashboardShell({
  refetchAuth,
  onAuthChange,
  initialTab,
  openCreate,
}: {
  refetchAuth: () => Promise<unknown>;
  onAuthChange: () => void;
  initialTab?: SectionTabId;
  openCreate?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<SectionTabId>(initialTab ?? "overview");

  async function logout() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      await refetchAuth();
      onAuthChange();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-7">
        <div>
          <h2 className="font-serif-display text-xl text-ink sm:text-2xl">
            Kamaliya&apos;s Admin Desk
          </h2>
          <p className="font-cormorant text-sm text-ink/60">
            tend to every corner of the world
          </p>
        </div>
        <Button
          variant="outline"
          onClick={logout}
          disabled={busy}
          className="rounded-full border-line text-ink hover:bg-blush"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Log out</span>
        </Button>
      </header>
      <Tabs value={tab} onValueChange={(v) => setTab(v as SectionTabId)} className="flex min-h-0 flex-1 flex-col">
        <div className="border-b border-line px-3 pt-2 sm:px-5">
          <TabsList className="flex h-auto w-full min-w-max justify-start gap-1 overflow-x-auto rounded-full bg-blush/50 p-1">
            {TABS.map((t) => (
              <TabsTrigger
                key={t.id}
                value={t.id}
                className="shrink-0 rounded-full px-3 py-1.5 text-sm text-ink/80 data-[state=active]:bg-brand data-[state=active]:text-on-brand"
              >
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <div className="pastel-scroll min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-7">
          <TabsContent value="overview" className="mt-0 outline-none">
            <OverviewTab />
          </TabsContent>
          <TabsContent value="diary" className="mt-0 outline-none">
            <DiaryTab autoCreate={tab === "diary" ? openCreate : false} />
          </TabsContent>
          <TabsContent value="memories" className="mt-0 outline-none">
            <MemoriesTab autoCreate={tab === "memories" ? openCreate : false} />
          </TabsContent>
          <TabsContent value="moments" className="mt-0 outline-none">
            <MomentsTab />
          </TabsContent>
          <TabsContent value="gallery" className="mt-0 outline-none">
            <GalleryTab />
          </TabsContent>
          <TabsContent value="letters" className="mt-0 outline-none">
            <LettersTab />
          </TabsContent>
          <TabsContent value="playlist" className="mt-0 outline-none">
            <PlaylistTab />
          </TabsContent>
          <TabsContent value="guestbook" className="mt-0 outline-none">
            <GuestbookTab />
          </TabsContent>
          <TabsContent value="appearance" className="mt-0 outline-none">
            <AppearanceTab />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}

function OverviewTab() {
  const { data: stats, isLoading } = useStats(true);
  const { data: entries = [] } = useEntries();
  const { toast } = useToast();
  const [exporting, setExporting] = useState(false);

  async function exportJson() {
    setExporting(true);
    try {
      await downloadJsonBackup();
      toast({ title: "Backup downloaded — keep it somewhere safe 🌸" });
    } catch (err) {
      toast({ title: "Could not export", description: errMsg(err), variant: "destructive" });
    } finally {
      setExporting(false);
    }
  }

  function exportPrintable() {
    if (entries.length === 0) {
      toast({ title: "No diary pages to print yet" });
      return;
    }
    printDiaryBook(entries);
  }

  const cards = [
    { label: "Diary Entries", value: stats?.entries },
    { label: "Photographs", value: stats?.photos },
    { label: "Memories", value: stats?.memories },
    { label: "Letters", value: stats?.letters },
    { label: "Moments", value: stats?.moments },
    { label: "Songs", value: stats?.songs },
    { label: "Drafts", value: stats?.drafts },
    { label: "Private items", value: stats?.privates },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        {cards.map((c) => (
          <Card
            key={c.label}
            className="rounded-3xl border-line bg-sheet/80 shadow-sm"
          >
            <CardContent className="p-4 sm:p-5">
              {isLoading || c.value === undefined ? (
                <Skeleton className="h-8 w-12 bg-blush/70" />
              ) : (
                <p className="font-serif-display text-3xl text-ink">{c.value}</p>
              )}
              <p className="mt-1 text-xs uppercase tracking-wide text-ink/60">
                {c.label}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <section aria-label="Export and backup" className="rounded-3xl border border-line bg-sheet/80 p-5">
        <h3 className="mb-1 font-serif-display text-lg text-ink">Export diary</h3>
        <p className="mb-4 font-cormorant text-sm text-ink/60">
          Keep a copy of your little world — a full data backup, or a print-ready book of every published page.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button
            onClick={exportJson}
            disabled={exporting}
            className="rounded-full bg-brand text-on-brand hover:bg-brand-deep"
          >
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileJson className="h-4 w-4" />}
            Download JSON backup
          </Button>
          <Button
            onClick={exportPrintable}
            variant="outline"
            className="rounded-full border-line text-ink hover:bg-blush"
          >
            <Printer className="h-4 w-4" /> Print / PDF book
          </Button>
        </div>
      </section>

      <section aria-label="Recent activity">
        <h3 className="mb-3 font-serif-display text-lg text-ink">Recent activity</h3>
        {isLoading ? (
          <ListSkeleton rows={3} />
        ) : !stats || stats.recentEntries.length === 0 ? (
          <Empty>No diary activity yet — the first page is waiting 🌸</Empty>
        ) : (
          <div className="space-y-2">
            {stats.recentEntries.map((e) => (
              <div
                key={e.id}
                className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-sheet/80 p-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-serif-display text-ink">{e.title}</p>
                  <p className="mt-0.5 text-xs text-ink/55">
                    Updated {fmtDate(e.updatedAt)}
                  </p>
                </div>
                <Badge className="rounded-full bg-blush text-ink">{e.mood}</Badge>
                <StatusBadges status={e.status} visibility={e.visibility} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

interface DiaryForm {
  id: string | null;
  title: string;
  entryDate: string;
  mood: string;
  moodEmoji: string;
  content: string;
  imageUrl: string;
  stickers: string[];
  status: string;
  visibility: string;
}

function emptyDiary(): DiaryForm {
  return {
    id: null,
    title: "",
    entryDate: todayStr(),
    mood: "Happy",
    moodEmoji: "🌸",
    content: "",
    imageUrl: "",
    stickers: [],
    status: "published",
    visibility: "public",
  };
}

function DiaryTab({ autoCreate = false }: { autoCreate?: boolean }) {
  const { data: entries, isLoading } = useEntries();
  const refreshAll = useRefreshAll();
  const { toast } = useToast();
  const [form, setForm] = useState<DiaryForm | null>(null);
  const [saving, setSaving] = useState(false);

  // Quick-create (FAB): jump straight into a fresh page.
  useEffect(() => {
    if (autoCreate) setForm(emptyDiary());
  }, [autoCreate]);

  function edit(e: DiaryEntry) {
    setForm({
      id: e.id,
      title: e.title,
      entryDate: dateInput(e.entryDate),
      mood: e.mood,
      moodEmoji: e.moodEmoji,
      content: e.content,
      imageUrl: e.imageUrl ?? "",
      stickers: parseStickers(e.stickers),
      status: e.status,
      visibility: e.visibility,
    });
  }

  async function save() {
    if (!form) return;
    if (!form.title.trim()) {
      toast({ title: "Give your entry a title first", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const body = {
        title: form.title.trim(),
        content: form.content,
        mood: form.mood,
        moodEmoji: form.moodEmoji,
        entryDate: toIso(form.entryDate),
        imageUrl: form.imageUrl,
        stickers: form.stickers,
        status: form.status,
        visibility: form.visibility,
      };
      if (form.id) await adminApi.update("/api/entries", form.id, body);
      else await adminApi.create("/api/entries", body);
      toast({ title: form.id ? "Entry updated" : "Entry saved to your diary" });
      setForm(null);
      refreshAll();
    } catch (err) {
      toast({ title: "Could not save entry", description: errMsg(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-serif-display text-lg text-ink">Diary entries</h3>
        {!form ? (
          <Button
            onClick={() => setForm(emptyDiary())}
            className="rounded-full bg-brand text-on-brand hover:bg-brand/85"
          >
            <Plus className="h-4 w-4" /> New Entry
          </Button>
        ) : null}
      </div>

      {form ? (
        <FormPanel
          title={form.id ? "Edit entry" : "New diary entry"}
          onSave={save}
          onCancel={() => setForm(null)}
          saving={saving}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="diary-title" className="text-ink">
                Title
              </Label>
              <Input
                id="diary-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="A day worth remembering"
                className="rounded-2xl border-line bg-sheet text-ink"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="diary-date" className="text-ink">
                Date
              </Label>
              <Input
                id="diary-date"
                type="date"
                value={form.entryDate}
                onChange={(e) => setForm({ ...form, entryDate: e.target.value })}
                className="rounded-2xl border-line bg-sheet text-ink"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-ink">Mood</Label>
              <Select
                value={form.mood}
                onValueChange={(v) => {
                  const m = MOODS.find((x) => x.name === v);
                  if (m) setForm({ ...form, mood: m.name, moodEmoji: m.emoji });
                }}
              >
                <SelectTrigger className="rounded-2xl border-line bg-sheet text-ink">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-line bg-cream text-ink">
                  {MOODS.map((m) => (
                    <SelectItem key={m.name} value={m.name}>
                      {m.emoji} {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-ink">Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setForm({ ...form, status: v })}
              >
                <SelectTrigger className="rounded-2xl border-line bg-sheet text-ink">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-line bg-cream text-ink">
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-ink">Visibility</Label>
              <Select
                value={form.visibility}
                onValueChange={(v) => setForm({ ...form, visibility: v })}
              >
                <SelectTrigger className="rounded-2xl border-line bg-sheet text-ink">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-line bg-cream text-ink">
                  <SelectItem value="public">Public</SelectItem>
                  <SelectItem value="private">Private</SelectItem>
                  <SelectItem value="unlisted">Unlisted</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="diary-image" className="text-ink">
                Image
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="diary-image"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="https://... or upload"
                  className="rounded-2xl border-line bg-sheet text-ink"
                />
                <UploadButton onUploaded={(url) => setForm({ ...form, imageUrl: url })} />
              </div>
            </div>
          </div>

          {form.imageUrl ? (
            <img
              src={form.imageUrl}
              alt="Entry preview"
              className="h-40 w-full max-w-md rounded-2xl object-cover"
            />
          ) : null}

          <div className="space-y-2">
            <Label className="text-ink">Stickers</Label>
            <div className="flex flex-wrap items-center gap-2">
              {STICKER_CHOICES.map((s) => {
                const active = form.stickers.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    aria-label={`Toggle sticker ${s}`}
                    aria-pressed={active}
                    onClick={() =>
                      setForm({
                        ...form,
                        stickers: active
                          ? form.stickers.filter((x) => x !== s)
                          : [...form.stickers, s],
                      })
                    }
                    className={`h-9 w-9 rounded-full text-lg transition ${
                      active
                        ? "bg-brand shadow"
                        : "border border-line bg-sheet hover:bg-blush/60"
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
            {form.stickers.length ? (
              <div className="flex flex-wrap gap-1.5">
                {form.stickers.map((s) => (
                  <Badge key={s} className="rounded-full bg-blush text-ink">
                    {s}
                  </Badge>
                ))}
              </div>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="diary-content" className="text-ink">
              Content
            </Label>
            <Textarea
              id="diary-content"
              rows={8}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder="Dear diary..."
              className="font-handwriting rounded-2xl border-line bg-sheet text-lg text-ink"
            />
          </div>
        </FormPanel>
      ) : null}

      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : !entries || entries.length === 0 ? (
        <Empty>No diary entries yet — write your first page 🌸</Empty>
      ) : (
        <div className="pastel-scroll max-h-[55vh] space-y-2 overflow-y-auto pr-1">
          {entries.map((e) => (
            <div
              key={e.id}
              className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-sheet/80 p-4"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-serif-display text-ink">{e.title}</p>
                <p className="mt-0.5 text-xs text-ink/55">{fmtDate(e.entryDate)}</p>
              </div>
              <Badge className="rounded-full bg-blush text-ink">
                {e.moodEmoji} {e.mood}
              </Badge>
              <StatusBadges status={e.status} visibility={e.visibility} />
              <div className="flex gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => edit(e)}
                  aria-label={`Edit ${e.title}`}
                  className="text-ink/70 hover:bg-blush"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <DeleteButton
                  collection="/api/entries"
                  id={e.id}
                  label="Entry"
                  onDone={refreshAll}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface MemoryForm {
  id: string | null;
  title: string;
  caption: string;
  memoryDate: string;
  sticker: string;
  featured: boolean;
  imageUrl: string;
}

function emptyMemory(): MemoryForm {
  return {
    id: null,
    title: "",
    caption: "",
    memoryDate: todayStr(),
    sticker: "",
    featured: false,
    imageUrl: "",
  };
}

function MemoriesTab({ autoCreate = false }: { autoCreate?: boolean }) {
  const { data: memories, isLoading } = useMemories();
  const refreshAll = useRefreshAll();
  const { toast } = useToast();
  const [form, setForm] = useState<MemoryForm | null>(null);
  const [saving, setSaving] = useState(false);

  // Quick-create (FAB): jump straight into a new memory.
  useEffect(() => {
    if (autoCreate) setForm(emptyMemory());
  }, [autoCreate]);

  function edit(m: Memory) {
    setForm({
      id: m.id,
      title: m.title,
      caption: m.caption,
      memoryDate: dateInput(m.memoryDate),
      sticker: m.sticker,
      featured: m.featured,
      imageUrl: m.imageUrl,
    });
  }

  async function save() {
    if (!form) return;
    if (!form.title.trim() || !form.imageUrl.trim()) {
      toast({
        title: "A memory needs a title and an image",
        variant: "destructive",
      });
      return;
    }
    setSaving(true);
    try {
      const body = {
        title: form.title.trim(),
        imageUrl: form.imageUrl.trim(),
        caption: form.caption,
        memoryDate: toIso(form.memoryDate),
        sticker: form.sticker,
        featured: form.featured,
      };
      if (form.id) await adminApi.update("/api/memories", form.id, body);
      else await adminApi.create("/api/memories", body);
      toast({ title: form.id ? "Memory updated" : "Memory added to the wall" });
      setForm(null);
      refreshAll();
    } catch (err) {
      toast({ title: "Could not save memory", description: errMsg(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-serif-display text-lg text-ink">Memory wall</h3>
        {!form ? (
          <Button
            onClick={() => setForm(emptyMemory())}
            className="rounded-full bg-brand text-on-brand hover:bg-brand/85"
          >
            <Plus className="h-4 w-4" /> New Memory
          </Button>
        ) : null}
      </div>

      {form ? (
        <FormPanel
          title={form.id ? "Edit memory" : "New memory"}
          onSave={save}
          onCancel={() => setForm(null)}
          saving={saving}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="mem-title" className="text-ink">
                Title
              </Label>
              <Input
                id="mem-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="rounded-2xl border-line bg-sheet text-ink"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mem-date" className="text-ink">
                Date
              </Label>
              <Input
                id="mem-date"
                type="date"
                value={form.memoryDate}
                onChange={(e) => setForm({ ...form, memoryDate: e.target.value })}
                className="rounded-2xl border-line bg-sheet text-ink"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mem-sticker" className="text-ink">
                Sticker emoji
              </Label>
              <Input
                id="mem-sticker"
                value={form.sticker}
                onChange={(e) => setForm({ ...form, sticker: e.target.value })}
                placeholder="🌷"
                className="rounded-2xl border-line bg-sheet text-ink"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mem-image" className="text-ink">
                Image
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="mem-image"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="https://... or upload"
                  className="rounded-2xl border-line bg-sheet text-ink"
                />
                <UploadButton onUploaded={(url) => setForm({ ...form, imageUrl: url })} />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mem-caption" className="text-ink">
              Caption
            </Label>
            <Textarea
              id="mem-caption"
              rows={3}
              value={form.caption}
              onChange={(e) => setForm({ ...form, caption: e.target.value })}
              className="font-handwriting rounded-2xl border-line bg-sheet text-lg text-ink"
            />
          </div>

          <div className="flex items-center gap-3">
            <Switch
              id="mem-featured"
              checked={form.featured}
              onCheckedChange={(v) => setForm({ ...form, featured: v })}
            />
            <Label
              id="mem-featured-label"
              htmlFor="mem-featured"
              className="flex items-center gap-1.5 text-ink"
            >
              <Star className="h-4 w-4 text-brand" /> Featured memory
            </Label>
          </div>

          {form.imageUrl ? (
            <img
              src={form.imageUrl}
              alt="Memory preview"
              className="h-40 w-full max-w-md rounded-2xl object-cover"
            />
          ) : null}
        </FormPanel>
      ) : null}

      {isLoading ? (
        <ListSkeleton rows={3} />
      ) : !memories || memories.length === 0 ? (
        <Empty>No memories yet — add your first one 🌷</Empty>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {memories.map((m) => (
            <Card
              key={m.id}
              className="overflow-hidden rounded-3xl border-line bg-sheet/80 shadow-sm"
            >
              <CardContent className="space-y-2 p-4">
                {m.imageUrl ? (
                  <img
                    src={m.imageUrl}
                    alt={m.title}
                    className="h-36 w-full rounded-2xl object-cover"
                  />
                ) : null}
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-serif-display text-ink">{m.title}</p>
                  {m.featured ? (
                    <Star className="h-4 w-4 shrink-0 fill-brand text-brand" />
                  ) : null}
                </div>
                {m.caption ? (
                  <p className="line-clamp-2 font-cormorant text-sm text-ink/65">
                    {m.sticker ? `${m.sticker} ` : ""}
                    {m.caption}
                  </p>
                ) : null}
                <p className="text-xs text-ink/50">{fmtDate(m.memoryDate)}</p>
                <div className="flex justify-end gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => edit(m)}
                    aria-label={`Edit ${m.title}`}
                    className="text-ink/70 hover:bg-blush"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <DeleteButton
                    collection="/api/memories"
                    id={m.id}
                    label="Memory"
                    onDone={refreshAll}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

interface MomentForm {
  id: string | null;
  title: string;
  note: string;
  icon: string;
  momentDate: string;
}

function emptyMoment(): MomentForm {
  return { id: null, title: "", note: "", icon: "✨", momentDate: todayStr() };
}

function MomentsTab() {
  const { data: moments, isLoading } = useMoments();
  const refreshAll = useRefreshAll();
  const { toast } = useToast();
  const [form, setForm] = useState<MomentForm | null>(null);
  const [saving, setSaving] = useState(false);

  function edit(m: Moment) {
    setForm({
      id: m.id,
      title: m.title,
      note: m.note,
      icon: m.icon,
      momentDate: dateInput(m.momentDate),
    });
  }

  async function save() {
    if (!form) return;
    if (!form.title.trim()) {
      toast({ title: "Give the moment a title", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const body = {
        title: form.title.trim(),
        note: form.note,
        icon: form.icon,
        momentDate: toIso(form.momentDate),
      };
      if (form.id) await adminApi.update("/api/moments", form.id, body);
      else await adminApi.create("/api/moments", body);
      toast({ title: form.id ? "Moment updated" : "Moment captured" });
      setForm(null);
      refreshAll();
    } catch (err) {
      toast({ title: "Could not save moment", description: errMsg(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-serif-display text-lg text-ink">Little moments</h3>
        {!form ? (
          <Button
            onClick={() => setForm(emptyMoment())}
            className="rounded-full bg-brand text-on-brand hover:bg-brand/85"
          >
            <Plus className="h-4 w-4" /> New Moment
          </Button>
        ) : null}
      </div>

      {form ? (
        <FormPanel
          title={form.id ? "Edit moment" : "New moment"}
          onSave={save}
          onCancel={() => setForm(null)}
          saving={saving}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="mom-title" className="text-ink">
                Title
              </Label>
              <Input
                id="mom-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="rounded-2xl border-line bg-sheet text-ink"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mom-date" className="text-ink">
                Date
              </Label>
              <Input
                id="mom-date"
                type="date"
                value={form.momentDate}
                onChange={(e) => setForm({ ...form, momentDate: e.target.value })}
                className="rounded-2xl border-line bg-sheet text-ink"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mom-icon" className="text-ink">
                Icon emoji
              </Label>
              <Input
                id="mom-icon"
                value={form.icon}
                onChange={(e) => setForm({ ...form, icon: e.target.value })}
                placeholder="✨"
                className="rounded-2xl border-line bg-sheet text-ink"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mom-note" className="text-ink">
              Note
            </Label>
            <Textarea
              id="mom-note"
              rows={4}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              className="font-handwriting rounded-2xl border-line bg-sheet text-lg text-ink"
            />
          </div>
        </FormPanel>
      ) : null}

      {isLoading ? (
        <ListSkeleton rows={3} />
      ) : !moments || moments.length === 0 ? (
        <Empty>No moments captured yet ✨</Empty>
      ) : (
        <div className="pastel-scroll max-h-[55vh] space-y-2 overflow-y-auto pr-1">
          {moments.map((m) => (
            <div
              key={m.id}
              className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-sheet/80 p-4"
            >
              <span className="text-2xl">{m.icon}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-serif-display text-ink">{m.title}</p>
                {m.note ? (
                  <p className="line-clamp-1 font-cormorant text-sm text-ink/65">
                    {m.note}
                  </p>
                ) : null}
              </div>
              <span className="text-xs text-ink/50">{fmtDate(m.momentDate)}</span>
              <div className="flex gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => edit(m)}
                  aria-label={`Edit ${m.title}`}
                  className="text-ink/70 hover:bg-blush"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <DeleteButton
                  collection="/api/moments"
                  id={m.id}
                  label="Moment"
                  onDone={refreshAll}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface GalleryForm {
  id: string | null;
  url: string;
  caption: string;
  category: string;
  imageDate: string;
}

function emptyGallery(): GalleryForm {
  return { id: null, url: "", caption: "", category: "", imageDate: todayStr() };
}

function GalleryTab() {
  const { data: images, isLoading } = useGallery();
  const refreshAll = useRefreshAll();
  const { toast } = useToast();
  const [form, setForm] = useState<GalleryForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [moving, setMoving] = useState(false);

  const sorted: GalleryImage[] = [...(images ?? [])].sort(
    (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)
  );

  function edit(g: GalleryImage) {
    setForm({
      id: g.id,
      url: g.url,
      caption: g.caption,
      category: g.category,
      imageDate: dateInput(g.imageDate),
    });
  }

  async function save() {
    if (!form) return;
    if (!form.url.trim()) {
      toast({ title: "Upload an image or paste a URL first", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const body = {
        url: form.url.trim(),
        caption: form.caption,
        category: form.category,
        imageDate: toIso(form.imageDate),
      };
      if (form.id) await adminApi.update("/api/gallery", form.id, body);
      else await adminApi.create("/api/gallery", body);
      toast({ title: form.id ? "Photo updated" : "Photo added to the gallery" });
      setForm(null);
      refreshAll();
    } catch (err) {
      toast({ title: "Could not save photo", description: errMsg(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function move(index: number, dir: -1 | 1) {
    const j = index + dir;
    if (j < 0 || j >= sorted.length) return;
    const a = sorted[index];
    const b = sorted[j];
    setMoving(true);
    try {
      await adminApi.update("/api/gallery", a.id, { sortOrder: b.sortOrder || j });
      await adminApi.update("/api/gallery", b.id, { sortOrder: a.sortOrder || index });
      refreshAll();
    } catch (err) {
      toast({ title: "Could not reorder", description: errMsg(err), variant: "destructive" });
    } finally {
      setMoving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-serif-display text-lg text-ink">Gallery</h3>
        {!form ? (
          <Button
            onClick={() => setForm(emptyGallery())}
            className="rounded-full bg-brand text-on-brand hover:bg-brand/85"
          >
            <Plus className="h-4 w-4" /> Add Photo
          </Button>
        ) : null}
      </div>

      {form ? (
        <FormPanel
          title={form.id ? "Edit photo" : "New photo"}
          onSave={save}
          onCancel={() => setForm(null)}
          saving={saving}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="gal-url" className="text-ink">
                Image URL
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="gal-url"
                  value={form.url}
                  onChange={(e) => setForm({ ...form, url: e.target.value })}
                  placeholder="https://... or upload"
                  className="rounded-2xl border-line bg-sheet text-ink"
                />
                <UploadButton onUploaded={(url) => setForm({ ...form, url })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gal-date" className="text-ink">
                Date
              </Label>
              <Input
                id="gal-date"
                type="date"
                value={form.imageDate}
                onChange={(e) => setForm({ ...form, imageDate: e.target.value })}
                className="rounded-2xl border-line bg-sheet text-ink"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="gal-category" className="text-ink">
                Category
              </Label>
              <Input
                id="gal-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="Travel, Us, Little things..."
                className="rounded-2xl border-line bg-sheet text-ink"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gal-caption" className="text-ink">
              Caption
            </Label>
            <Textarea
              id="gal-caption"
              rows={2}
              value={form.caption}
              onChange={(e) => setForm({ ...form, caption: e.target.value })}
              className="font-handwriting rounded-2xl border-line bg-sheet text-lg text-ink"
            />
          </div>
          {form.url ? (
            <img
              src={form.url}
              alt="Gallery preview"
              className="h-40 w-full max-w-md rounded-2xl object-cover"
            />
          ) : null}
        </FormPanel>
      ) : null}

      {isLoading ? (
        <ListSkeleton rows={3} />
      ) : sorted.length === 0 ? (
        <Empty>The gallery is waiting for its first photograph 📷</Empty>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((g, i) => (
            <Card
              key={g.id}
              className="overflow-hidden rounded-3xl border-line bg-sheet/80 shadow-sm"
            >
              <CardContent className="space-y-2 p-4">
                <img
                  src={g.url}
                  alt={g.caption || "Gallery image"}
                  className="h-40 w-full rounded-2xl object-cover"
                />
                <div className="flex items-center justify-between gap-2">
                  <p className="line-clamp-1 font-cormorant text-sm text-ink/75">
                    {g.caption || "Untitled photo"}
                  </p>
                  {g.category ? (
                    <Badge className="shrink-0 rounded-full bg-lav text-ink">
                      {g.category}
                    </Badge>
                  ) : null}
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      disabled={moving || i === 0}
                      onClick={() => move(i, -1)}
                      aria-label="Move up"
                      className="text-ink/70 hover:bg-blush"
                    >
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      disabled={moving || i === sorted.length - 1}
                      onClick={() => move(i, 1)}
                      aria-label="Move down"
                      className="text-ink/70 hover:bg-blush"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => edit(g)}
                      aria-label="Edit photo"
                      className="text-ink/70 hover:bg-blush"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <DeleteButton
                      collection="/api/gallery"
                      id={g.id}
                      label="Photo"
                      onDone={refreshAll}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

interface LetterForm {
  id: string | null;
  title: string;
  body: string;
  kind: string;
  isPrivate: boolean;
  unlockAt: string;
}

function emptyLetter(): LetterForm {
  return { id: null, title: "", body: "", kind: LETTER_KINDS[0], isPrivate: false, unlockAt: "" };
}

function LettersTab() {
  const { data: letters, isLoading } = useLetters(true);
  const refreshAll = useRefreshAll();
  const { toast } = useToast();
  const [form, setForm] = useState<LetterForm | null>(null);
  const [saving, setSaving] = useState(false);

  function edit(l: Letter) {
    setForm({
      id: l.id,
      title: l.title,
      body: l.body,
      kind: l.kind,
      isPrivate: l.isPrivate,
      unlockAt: l.unlockAt ? new Date(l.unlockAt).toISOString().slice(0, 16) : "",
    });
  }

  async function save() {
    if (!form) return;
    if (!form.title.trim() || !form.body.trim()) {
      toast({ title: "A letter needs a title and words", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const body = {
        title: form.title.trim(),
        body: form.body,
        kind: form.kind,
        isPrivate: form.isPrivate,
        unlockAt: form.unlockAt ? new Date(form.unlockAt).toISOString() : null,
      };
      if (form.id) await adminApi.update("/api/letters", form.id, body);
      else await adminApi.create("/api/letters", body);
      toast({ title: form.id ? "Letter updated" : "Letter sealed and saved" });
      setForm(null);
      refreshAll();
    } catch (err) {
      toast({ title: "Could not save letter", description: errMsg(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-serif-display text-lg text-ink">Letters</h3>
        {!form ? (
          <Button
            onClick={() => setForm(emptyLetter())}
            className="rounded-full bg-brand text-on-brand hover:bg-brand/85"
          >
            <Plus className="h-4 w-4" /> New Letter
          </Button>
        ) : null}
      </div>

      {form ? (
        <FormPanel
          title={form.id ? "Edit letter" : "New letter"}
          onSave={save}
          onCancel={() => setForm(null)}
          saving={saving}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="let-title" className="text-ink">
                Title
              </Label>
              <Input
                id="let-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="rounded-2xl border-line bg-sheet text-ink"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-ink">Kind</Label>
              <Select value={form.kind} onValueChange={(v) => setForm({ ...form, kind: v })}>
                <SelectTrigger className="rounded-2xl border-line bg-sheet text-ink">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-line bg-cream text-ink">
                  {LETTER_KINDS.map((k) => (
                    <SelectItem key={k} value={k}>
                      {k}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Switch
              id="let-private"
              checked={form.isPrivate}
              onCheckedChange={(v) => setForm({ ...form, isPrivate: v })}
            />
            <Label htmlFor="let-private" className="text-ink">
              Private — only you can read it
            </Label>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="let-unlock" className="text-ink">
              Time capsule — unlock date (optional)
            </Label>
            <Input
              id="let-unlock"
              type="datetime-local"
              value={form.unlockAt}
              onChange={(e) => setForm({ ...form, unlockAt: e.target.value })}
              className="rounded-2xl border-line bg-sheet text-ink"
            />
            <p className="text-xs text-ink/50">
              Until this date arrives the letter stays sealed with a golden wax seal and a countdown.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="let-body" className="text-ink">
              Letter body
            </Label>
            <Textarea
              id="let-body"
              rows={8}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              className="font-handwriting rounded-2xl border-line bg-sheet text-lg text-ink"
            />
          </div>
        </FormPanel>
      ) : null}

      {isLoading ? (
        <ListSkeleton rows={3} />
      ) : !letters || letters.length === 0 ? (
        <Empty>No letters yet — write one from the heart 💗</Empty>
      ) : (
        <div className="pastel-scroll max-h-[55vh] space-y-2 overflow-y-auto pr-1">
          {letters.map((l) => (
            <div
              key={l.id}
              className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-sheet/80 p-4"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-serif-display text-ink">{l.title}</p>
                <p className="line-clamp-1 font-cormorant text-sm text-ink/65">
                  {l.body}
                </p>
              </div>
              <Badge className="rounded-full bg-lav text-ink">{l.kind}</Badge>
              {l.unlockAt && new Date(l.unlockAt) > new Date() ? (
                <Badge className="rounded-full bg-[#f7ecd6] text-[#8a6428]">
                  <Clock className="mr-1 h-3 w-3" /> Sealed
                </Badge>
              ) : null}
              {l.isPrivate ? (
                <Badge className="rounded-full bg-blush text-ink">
                  <Lock className="mr-1 h-3 w-3" /> Private
                </Badge>
              ) : null}
              <div className="flex gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => edit(l)}
                  aria-label={`Edit ${l.title}`}
                  className="text-ink/70 hover:bg-blush"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <DeleteButton
                  collection="/api/letters"
                  id={l.id}
                  label="Letter"
                  onDone={refreshAll}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface SongForm {
  id: string | null;
  title: string;
  artist: string;
  description: string;
  spotifyUrl: string;
  youtubeUrl: string;
  coverUrl: string;
}

function emptySong(): SongForm {
  return {
    id: null,
    title: "",
    artist: "",
    description: "",
    spotifyUrl: "",
    youtubeUrl: "",
    coverUrl: "",
  };
}

function PlaylistTab() {
  const { data: songs, isLoading } = useSongs();
  const refreshAll = useRefreshAll();
  const { toast } = useToast();
  const [form, setForm] = useState<SongForm | null>(null);
  const [saving, setSaving] = useState(false);

  function edit(s: Song) {
    setForm({
      id: s.id,
      title: s.title,
      artist: s.artist,
      description: s.description,
      spotifyUrl: s.spotifyUrl ?? "",
      youtubeUrl: s.youtubeUrl ?? "",
      coverUrl: s.coverUrl ?? "",
    });
  }

  async function save() {
    if (!form) return;
    if (!form.title.trim() || !form.artist.trim()) {
      toast({ title: "A song needs a title and an artist", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const body = {
        title: form.title.trim(),
        artist: form.artist.trim(),
        description: form.description,
        spotifyUrl: form.spotifyUrl,
        youtubeUrl: form.youtubeUrl,
        coverUrl: form.coverUrl,
      };
      if (form.id) await adminApi.update("/api/songs", form.id, body);
      else await adminApi.create("/api/songs", body);
      toast({ title: form.id ? "Song updated" : "Song added to the playlist" });
      setForm(null);
      refreshAll();
    } catch (err) {
      toast({ title: "Could not save song", description: errMsg(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-serif-display text-lg text-ink">Playlist</h3>
        {!form ? (
          <Button
            onClick={() => setForm(emptySong())}
            className="rounded-full bg-brand text-on-brand hover:bg-brand/85"
          >
            <Plus className="h-4 w-4" /> Add Song
          </Button>
        ) : null}
      </div>

      {form ? (
        <FormPanel
          title={form.id ? "Edit song" : "New song"}
          onSave={save}
          onCancel={() => setForm(null)}
          saving={saving}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="song-title" className="text-ink">
                Title
              </Label>
              <Input
                id="song-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="rounded-2xl border-line bg-sheet text-ink"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="song-artist" className="text-ink">
                Artist
              </Label>
              <Input
                id="song-artist"
                value={form.artist}
                onChange={(e) => setForm({ ...form, artist: e.target.value })}
                className="rounded-2xl border-line bg-sheet text-ink"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="song-spotify" className="text-ink">
                Spotify URL
              </Label>
              <Input
                id="song-spotify"
                value={form.spotifyUrl}
                onChange={(e) => setForm({ ...form, spotifyUrl: e.target.value })}
                className="rounded-2xl border-line bg-sheet text-ink"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="song-youtube" className="text-ink">
                YouTube URL
              </Label>
              <Input
                id="song-youtube"
                value={form.youtubeUrl}
                onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
                className="rounded-2xl border-line bg-sheet text-ink"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="song-cover" className="text-ink">
                Cover image
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="song-cover"
                  value={form.coverUrl}
                  onChange={(e) => setForm({ ...form, coverUrl: e.target.value })}
                  placeholder="https://... or upload"
                  className="rounded-2xl border-line bg-sheet text-ink"
                />
                <UploadButton
                  label="Upload cover"
                  onUploaded={(url) => setForm({ ...form, coverUrl: url })}
                />
              </div>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="song-desc" className="text-ink">
              Why this song
            </Label>
            <Textarea
              id="song-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="font-handwriting rounded-2xl border-line bg-sheet text-lg text-ink"
            />
          </div>
        </FormPanel>
      ) : null}

      {isLoading ? (
        <ListSkeleton rows={3} />
      ) : !songs || songs.length === 0 ? (
        <Empty>No songs yet — add the soundtrack of us 🎵</Empty>
      ) : (
        <div className="pastel-scroll max-h-[55vh] space-y-2 overflow-y-auto pr-1">
          {songs.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-sheet/80 p-4"
            >
              {s.coverUrl ? (
                <img
                  src={s.coverUrl}
                  alt={`${s.title} cover`}
                  className="h-12 w-12 shrink-0 rounded-xl object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blush">
                  <Sparkles className="h-5 w-5 text-brand" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-serif-display text-ink">
                  {s.title} <span className="text-sm font-normal">— {s.artist}</span>
                </p>
                {s.description ? (
                  <p className="line-clamp-1 font-cormorant text-sm text-ink/65">
                    {s.description}
                  </p>
                ) : null}
              </div>
              {s.spotifyUrl ? (
                <Badge
                  variant="outline"
                  className="rounded-full border-line text-ink/70"
                >
                  Spotify
                </Badge>
              ) : null}
              {s.youtubeUrl ? (
                <Badge
                  variant="outline"
                  className="rounded-full border-line text-ink/70"
                >
                  YouTube
                </Badge>
              ) : null}
              <div className="flex gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => edit(s)}
                  aria-label={`Edit ${s.title}`}
                  className="text-ink/70 hover:bg-blush"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <DeleteButton
                  collection="/api/songs"
                  id={s.id}
                  label="Song"
                  onDone={refreshAll}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface AppearanceForm {
  welcomeTitle: string;
  brandPhrase: string;
  aboutText: string;
  profileImage: string;
  theme: ThemeId;
  musicEnabled: boolean;
  animationsEnabled: boolean;
  sections: Record<string, boolean>;
}

function AppearanceTab() {
  const { data: settings, isLoading } = useSettings();
  const refreshAll = useRefreshAll();
  const { toast } = useToast();
  const [form, setForm] = useState<AppearanceForm | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings && !form) {
      setForm({
        welcomeTitle: settings.welcomeTitle ?? "",
        brandPhrase: settings.brandPhrase ?? "",
        aboutText: settings.aboutText ?? "",
        profileImage: settings.profileImage ?? "",
        theme: isThemeId(settings.theme) ? settings.theme : "blush",
        musicEnabled: settings.musicEnabled,
        animationsEnabled: settings.animationsEnabled,
        sections: parseSections(settings.sectionsConfig),
      });
    }
  }, [settings, form]);

  async function save() {
    if (!form) return;
    setSaving(true);
    try {
      await adminApi.saveSettings({
        welcomeTitle: form.welcomeTitle,
        brandPhrase: form.brandPhrase,
        aboutText: form.aboutText,
        profileImage: form.profileImage || null,
        theme: form.theme,
        musicEnabled: form.musicEnabled,
        animationsEnabled: form.animationsEnabled,
        sectionsConfig: form.sections,
      });
      // Apply the chosen theme instantly for this visitor too.
      applyTheme(form.theme);
      toast({ title: "Saved — your world has been updated 💗" });
      refreshAll();
    } catch (err) {
      toast({ title: "Could not save settings", description: errMsg(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  if (isLoading || !form) return <ListSkeleton rows={4} />;

  return (
    <div className="space-y-6">
      <FormPanel
        title="Appearance & settings"
        onSave={save}
        onCancel={() => undefined}
        saving={saving}
        saveLabel="Save settings"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="set-welcome" className="text-ink">
              Welcome title
            </Label>
            <Input
              id="set-welcome"
              value={form.welcomeTitle}
              onChange={(e) => setForm({ ...form, welcomeTitle: e.target.value })}
              className="rounded-2xl border-line bg-sheet text-ink"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="set-phrase" className="text-ink">
              Brand phrase
            </Label>
            <Input
              id="set-phrase"
              value={form.brandPhrase}
              onChange={(e) => setForm({ ...form, brandPhrase: e.target.value })}
              className="rounded-2xl border-line bg-sheet text-ink"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="set-about" className="text-ink">
            About me
          </Label>
          <Textarea
            id="set-about"
            rows={8}
            value={form.aboutText}
            onChange={(e) => setForm({ ...form, aboutText: e.target.value })}
            className="font-handwriting rounded-2xl border-line bg-sheet text-lg text-ink"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {form.profileImage ? (
            <img
              src={form.profileImage}
              alt="Profile preview"
              className="h-20 w-20 rounded-full object-cover ring-2 ring-brand"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blush ring-2 ring-brand">
              <Sparkles className="h-7 w-7 text-brand" />
            </div>
          )}
          <Input
            value={form.profileImage}
            onChange={(e) => setForm({ ...form, profileImage: e.target.value })}
            placeholder="Profile photo URL"
            className="max-w-xs rounded-2xl border-line bg-sheet text-ink"
            aria-label="Profile photo URL"
          />
          <UploadButton
            label="Upload photo"
            onUploaded={(url) => setForm({ ...form, profileImage: url })}
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-ink">Theme — the colour of the whole world</Label>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setForm({ ...form, theme: t.id })}
                className={`flex flex-col items-center gap-1 rounded-2xl border px-3 py-3 transition ${
                  form.theme === t.id
                    ? "border-brand bg-blush shadow-[0_6px_18px_var(--glass-shadow)]"
                    : "border-line bg-sheet/70 hover:bg-blush/50"
                }`}
                aria-pressed={form.theme === t.id}
              >
                <span className="text-2xl" aria-hidden>{t.emoji}</span>
                <span className="text-sm font-medium text-ink">{t.label}</span>
                <span className="text-[11px] text-mut">{t.hint}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-2xl border border-line bg-sheet/70 px-4 py-3">
            <div>
              <p className="text-sm text-ink">Ambient music</p>
              <p className="text-xs text-ink/50">Play soft music in the background</p>
            </div>
            <Switch
              checked={form.musicEnabled}
              onCheckedChange={(v) => setForm({ ...form, musicEnabled: v })}
              aria-label="Enable ambient music"
            />
          </div>
          <div className="flex items-center justify-between rounded-2xl border border-line bg-sheet/70 px-4 py-3">
            <div>
              <p className="text-sm text-ink">Animations</p>
              <p className="text-xs text-ink/50">Gentle motion across the site</p>
            </div>
            <Switch
              checked={form.animationsEnabled}
              onCheckedChange={(v) => setForm({ ...form, animationsEnabled: v })}
              aria-label="Enable animations"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-ink">Section visibility</Label>
          <div className="grid gap-3 sm:grid-cols-2">
            {SECTION_KEYS.map((key) => (
              <div
                key={key}
                className="flex items-center justify-between rounded-2xl border border-line bg-sheet/70 px-4 py-3"
              >
                <div>
                  <p className="text-sm capitalize text-ink">{key}</p>
                  <p className="text-xs text-ink/50">{SECTION_HINTS[key]}</p>
                </div>
                <Switch
                  checked={form.sections[key]}
                  onCheckedChange={(v) =>
                    setForm({ ...form, sections: { ...form.sections, [key]: v } })
                  }
                  aria-label={`Show ${key} section`}
                />
              </div>
            ))}
          </div>
        </div>
      </FormPanel>
    </div>
  );
}

function GuestbookTab() {
  const { data: messages, isLoading } = useGuestbookAdmin(true);
  const refreshAll = useRefreshAll();
  const { toast } = useToast();

  async function setApproved(m: GuestbookMessage, approved: boolean) {
    try {
      await adminApi.update("/api/guestbook", m.id, { approved });
      toast({ title: approved ? "Petal pinned to the wall 🌸" : "Petal hidden" });
      refreshAll();
    } catch (err) {
      toast({ title: "Could not update message", description: errMsg(err), variant: "destructive" });
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-serif-display text-lg text-ink">Guestbook — warm petals</h3>
      </div>
      <p className="font-cormorant text-sm text-ink/60">
        Notes visitors left for Kamali. Hidden petals stay saved but are not shown on the wall.
      </p>

      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : !messages || messages.length === 0 ? (
        <Empty>No petals yet — share your diary link so friends can say hello 🌷</Empty>
      ) : (
        <div className="pastel-scroll max-h-[55vh] space-y-2 overflow-y-auto pr-1">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-wrap items-center gap-3 rounded-2xl border border-line p-4 ${
                m.approved ? "bg-sheet/80" : "bg-blush/30"
              }`}
            >
              <span className="text-2xl" aria-hidden>{m.flower}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-cormorant text-base text-ink">
                  {m.message}
                </p>
                <p className="mt-0.5 text-xs text-ink/55">
                  — {m.name} · {fmtDate(m.createdAt)}
                </p>
              </div>
              <Badge
                className={`rounded-full ${m.approved ? "bg-blush text-ink" : "bg-lav text-ink"}`}
              >
                {m.approved ? "Visible" : "Hidden"}
              </Badge>
              <div className="flex gap-1">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setApproved(m, !m.approved)}
                  className="rounded-full text-ink/70 hover:bg-blush"
                  aria-label={m.approved ? `Hide message from ${m.name}` : `Show message from ${m.name}`}
                >
                  {m.approved ? "Hide" : "Show"}
                </Button>
                <DeleteButton
                  collection="/api/guestbook"
                  id={m.id}
                  label="Message"
                  onDone={refreshAll}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
