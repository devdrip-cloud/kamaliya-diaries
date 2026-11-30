export interface DiaryEntry {
  id: string;
  title: string;
  content: string;
  mood: string;
  moodEmoji: string;
  entryDate: string;
  imageUrl: string | null;
  stickers: string;
  status: string;
  visibility: string;
  unlistedToken: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Memory {
  id: string;
  title: string;
  caption: string;
  imageUrl: string;
  memoryDate: string;
  sticker: string;
  featured: boolean;
  sortOrder: number;
}

export interface Moment {
  id: string;
  title: string;
  note: string;
  icon: string;
  momentDate: string;
}

export interface GalleryImage {
  id: string;
  url: string;
  caption: string;
  category: string;
  imageDate: string;
  sortOrder: number;
}

export interface Letter {
  id: string;
  title: string;
  body: string;
  kind: string;
  isPrivate: boolean;
  unlockAt: string | null;
}

export interface GuestbookMessage {
  id: string;
  name: string;
  flower: string;
  message: string;
  approved: boolean;
  createdAt: string;
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  coverUrl: string | null;
  spotifyUrl: string | null;
  youtubeUrl: string | null;
  description: string;
  sortOrder: number;
}

export interface SiteSettings {
  id: string;
  welcomeTitle: string;
  brandPhrase: string;
  aboutText: string;
  profileImage: string | null;
  theme: string;
  musicEnabled: boolean;
  animationsEnabled: boolean;
  sectionsConfig: string;
}

export interface Stats {
  entries: number;
  photos: number;
  memories: number;
  letters: number;
  moments: number;
  songs: number;
  drafts: number;
  privates: number;
  recentEntries: {
    id: string;
    title: string;
    mood: string;
    updatedAt: string;
    status: string;
    visibility: string;
  }[];
}

export const MOODS: { name: string; emoji: string }[] = [
  { name: "Happy", emoji: "🌸" },
  { name: "Loved", emoji: "💗" },
  { name: "Peaceful", emoji: "🦋" },
  { name: "Sad", emoji: "🌧️" },
  { name: "Excited", emoji: "✨" },
  { name: "Grateful", emoji: "🌷" },
  { name: "Dreamy", emoji: "☁️" },
  { name: "Confused", emoji: "🌙" },
];

export const LETTER_KINDS = ["Future", "Younger", "Reflection", "Unsent", "Dreams", "Lessons"];

export const GUESTBOOK_FLOWERS = ["🌸", "🌷", "🌻", "🌼"] as const;

export type SectionTabId =
  | "overview"
  | "diary"
  | "memories"
  | "moments"
  | "gallery"
  | "letters"
  | "playlist"
  | "guestbook"
  | "appearance";
