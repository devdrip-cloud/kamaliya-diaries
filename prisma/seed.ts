import { PrismaClient } from "@prisma/client";
import crypto from "crypto";

const db = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

async function main() {
  // Admin
  const admin = await db.admin.findUnique({ where: { id: "main" } });
  if (!admin) {
    const password = process.env.ADMIN_PASSWORD || "kamaliya2025";
    await db.admin.create({ data: { id: "main", passwordHash: hashPassword(password) } });
    console.log("Admin seeded with default password: kamaliya2025 (set ADMIN_PASSWORD env to override)");
  }

  // Settings
  const settings = await db.siteSetting.findUnique({ where: { id: "main" } });
  if (!settings) {
    await db.siteSetting.create({
      data: {
        id: "main",
        welcomeTitle: "Welcome to Kamaliya's Little World",
        brandPhrase: "Loving the way I am 💗",
        aboutText:
          "Hi, I'm Kamali 🦋\n\nWelcome to my little corner of the internet.\n\nA place where I collect memories, write my thoughts, celebrate little moments and keep pieces of myself.\n\nSome days I write long pages, some days just a small note — but every word here belongs to me. This is my soft place, my quiet corner, my little universe of feelings.\n\nLoving the way I am 💗",
        profileImage: "/seed/portrait.png",
        theme: "blush",
        musicEnabled: true,
        animationsEnabled: true,
        sectionsConfig: JSON.stringify({}),
      },
    });
  }

  // Diary entries
  if ((await db.diaryEntry.count()) === 0) {
    await db.diaryEntry.createMany({
      data: [
        {
          title: "A Soft Beginning",
          content:
            "Today I finally started this little diary. It feels like opening a door to a room that has always been mine, waiting quietly for me to arrive.\n\nI want to remember the small things — the way morning light falls on my table, the smell of coffee, the sound of my favourite songs. One day, when I read these pages again, I hope I smile softly and think: she was doing her best, and she was beautiful all along.",
          mood: "Peaceful",
          moodEmoji: "🦋",
          entryDate: daysAgo(28),
          stickers: JSON.stringify(["🌸", "🦋"]),
          visibility: "public",
          status: "published",
        },
        {
          title: "Rainy Days & Warm Cups",
          content:
            "It rained all afternoon and I loved every minute of it. Wrapped in my blanket with a warm cup of chai, watching raindrops race down the window.\n\nSome people find rainy days gloomy. I find them gentle — like the sky is also allowed to be soft and slow. I wrote three pages today and finished a book I've been reading for weeks. Small wins deserve celebration too.",
          mood: "Grateful",
          moodEmoji: "🌷",
          entryDate: daysAgo(14),
          imageUrl: "/seed/rain.png",
          stickers: JSON.stringify(["🌧️", "☕"]),
          visibility: "public",
          status: "published",
        },
        {
          title: "Butterflies in the Garden",
          content:
            "I saw a butterfly today — the pale pink kind, the shy ones. It sat on a flower for the longest time, as if the whole world belonged to it.\n\nI think butterflies are proof that soft things can also be brave. They carry entire seasons on paper-thin wings. I want to be like that: gentle, but never afraid to fly.",
          mood: "Happy",
          moodEmoji: "🌸",
          entryDate: daysAgo(7),
          imageUrl: "/seed/butterfly.png",
          stickers: JSON.stringify(["🦋", "💗"]),
          visibility: "public",
          status: "published",
        },
        {
          title: "A Letter I'll Read Next Year",
          content:
            "Dear future me,\n\nI hope you are proud of yourself. I hope you kept loving the way you are. I hope the things you cried about tonight have turned into stories you tell with a smile.\n\nKeep collecting little moments. Keep dancing in your room. Keep being soft in a loud world.\n\nWith all my love,\nKamali 💗",
          mood: "Dreamy",
          moodEmoji: "☁️",
          entryDate: daysAgo(2),
          stickers: JSON.stringify(["🌙", "✨"]),
          visibility: "public",
          status: "published",
        },
        {
          title: "Late night thoughts (draft)",
          content:
            "Some thoughts are still finding their shape. I'll come back to this page when my heart knows the right words...",
          mood: "Confused",
          moodEmoji: "🌙",
          entryDate: daysAgo(1),
          stickers: JSON.stringify(["🌙"]),
          visibility: "private",
          status: "draft",
        },
      ],
    });
    console.log("Diary entries seeded");
  }

  // Memories
  if ((await db.memory.count()) === 0) {
    await db.memory.createMany({
      data: [
        {
          title: "Spring Morning",
          caption: "The day the garden bloomed and we forgot about time 🌷",
          imageUrl: "/seed/flowers.png",
          memoryDate: daysAgo(45),
          sticker: "🌷",
          featured: true,
          sortOrder: 0,
        },
        {
          title: "Coffee & Pages",
          caption: "Slow mornings, warm coffee and stories that stay ☕",
          imageUrl: "/seed/morning.png",
          memoryDate: daysAgo(30),
          sticker: "☕",
          sortOrder: 1,
        },
        {
          title: "That Golden Evening",
          caption: "We watched the sky turn pink and promised to remember it ✨",
          imageUrl: "/seed/sunset.png",
          memoryDate: daysAgo(20),
          sticker: "🌅",
          featured: true,
          sortOrder: 2,
        },
        {
          title: "Wings & Petals",
          caption: "A butterfly chose my flower today. Lucky me 🦋",
          imageUrl: "/seed/butterfly.png",
          memoryDate: daysAgo(12),
          sticker: "🦋",
          sortOrder: 3,
        },
        {
          title: "By the Sea",
          caption: "Salt in the air, sand in my shoes, peace in my heart 🐚",
          imageUrl: "/seed/beach.png",
          memoryDate: daysAgo(60),
          sticker: "🐚",
          sortOrder: 4,
        },
        {
          title: "Sweet Little Party",
          caption: "Strawberry cake and laughter — my two favourite things 🍰",
          imageUrl: "/seed/dessert.png",
          memoryDate: daysAgo(5),
          sticker: "🍰",
          sortOrder: 5,
        },
      ],
    });
    console.log("Memories seeded");
  }

  // Moments
  if ((await db.moment.count()) === 0) {
    await db.moment.createMany({
      data: [
        { title: "Favourite flowers", note: "Peonies and pink tulips — they make every room feel like spring.", icon: "🌷", momentDate: daysAgo(10) },
        { title: "Unexpected happiness", note: "Found an old photo today and laughed for ten straight minutes.", icon: "✨", momentDate: daysAgo(9) },
        { title: "Special conversation", note: "A talk that lasted till midnight and made everything feel lighter.", icon: "🌙", momentDate: daysAgo(6) },
        { title: "Rainy day ritual", note: "Chai, old songs and the window seat. The holy trinity of rainy days.", icon: "🌧️", momentDate: daysAgo(4) },
        { title: "Favourite place", note: "The corner of my room by the window — my whole world fits there.", icon: "☁️", momentDate: daysAgo(3) },
        { title: "Little thing worth keeping", note: "A stranger's kind compliment on my smile. Kept it in my heart forever.", icon: "💗", momentDate: daysAgo(1) },
      ],
    });
    console.log("Moments seeded");
  }

  // Gallery
  if ((await db.galleryImage.count()) === 0) {
    await db.galleryImage.createMany({
      data: [
        { url: "/seed/flowers.png", caption: "Spring blooms", category: "Nature", imageDate: daysAgo(45), sortOrder: 0 },
        { url: "/seed/butterfly.png", caption: "Wings and petals", category: "Nature", imageDate: daysAgo(12), sortOrder: 1 },
        { url: "/seed/sunset.png", caption: "Cotton candy skies", category: "Skies", imageDate: daysAgo(20), sortOrder: 2 },
        { url: "/seed/beach.png", caption: "Morning tides", category: "Skies", imageDate: daysAgo(60), sortOrder: 3 },
        { url: "/seed/morning.png", caption: "Coffee and pages", category: "Everyday", imageDate: daysAgo(30), sortOrder: 4 },
        { url: "/seed/dessert.png", caption: "Sweet celebration", category: "Everyday", imageDate: daysAgo(5), sortOrder: 5 },
        { url: "/seed/rain.png", caption: "Rainy window days", category: "Everyday", imageDate: daysAgo(14), sortOrder: 6 },
      ],
    });
    console.log("Gallery seeded");
  }

  // Letters
  if ((await db.letter.count()) === 0) {
    await db.letter.createMany({
      data: [
        {
          title: "To my future self",
          body: "Dear future Kamali,\n\nBy the time you read this, I hope you have seen more sunsets than you can count and cried fewer tears than you once did. I hope you still dance in your room when your favourite song plays. I hope you kept every promise you made to yourself on quiet nights.\n\nRemember: you never needed to be louder, harder or different. You just needed to be you.\n\nKeep loving the way you are.\n\n— past you 💗",
          kind: "Future",
          isPrivate: false,
        },
        {
          title: "To my younger self",
          body: "Dear little one,\n\nYou were never too sensitive. You were never too much. The world was simply still learning what to do with a heart as soft as yours.\n\nEverything you worried about — most of it never happened. And the things that did? You survived every single one, braver than you knew.\n\nI'm proud of you. I always was.\n\nWith love,\nthe person you grew into 🦋",
          kind: "Younger",
          isPrivate: false,
        },
        {
          title: "The unsent letter",
          body: "I wrote you a hundred words and deleted them a hundred times.\n\nSome feelings are not meant to be delivered — they are meant to be released. So here, in this little envelope, I let you go. Thank you for the lesson, whatever you were meant to teach me.",
          kind: "Unsent",
          isPrivate: false,
        },
        {
          title: "Things I want to always remember",
          body: "1. Softness is strength.\n2. Rest is productive.\n3. Flowers bloom in their own time — so do I.\n4. The best company is your own.\n5. When in doubt, water your plants and drink your water.\n6. You are allowed to begin again, any day, any hour.",
          kind: "Lessons",
          isPrivate: false,
        },
        {
          title: "Private reflections",
          body: "This letter is just for me. Some words live better behind a lock.",
          kind: "Reflection",
          isPrivate: true,
        },
      ],
    });
    console.log("Letters seeded");
  }

  // Songs
  if ((await db.song.count()) === 0) {
    await db.song.createMany({
      data: [
        {
          title: "Butterflies",
          artist: "Kacey Musgraves",
          spotifyUrl: "https://open.spotify.com/search/Kacey%20Musgraves%20Butterflies",
          youtubeUrl: "https://www.youtube.com/results?search_query=Kacey+Musgraves+Butterflies",
          description: "The song that feels like floating. My anthem, obviously 🦋",
          sortOrder: 0,
        },
        {
          title: "Perfect",
          artist: "Ed Sheeran",
          spotifyUrl: "https://open.spotify.com/search/Ed%20Sheeran%20Perfect",
          youtubeUrl: "https://www.youtube.com/results?search_query=Ed+Sheeran+Perfect",
          description: "For slow dancing alone in my room at midnight.",
          sortOrder: 1,
        },
        {
          title: "Until I Found You",
          artist: "Stephen Sanchez",
          spotifyUrl: "https://open.spotify.com/search/Stephen%20Sanchez%20Until%20I%20Found%20You",
          youtubeUrl: "https://www.youtube.com/results?search_query=Stephen+Sanchez+Until+I+Found+You",
          description: "Old-school romance in a three minute song. Sigh.",
          sortOrder: 2,
        },
        {
          title: "Sunkissed",
          artist: "Keshi",
          spotifyUrl: "https://open.spotify.com/search/Keshi%20Sunkissed",
          youtubeUrl: "https://www.youtube.com/results?search_query=Keshi+Sunkissed",
          description: "Summer in audio form. Best with windows down.",
          sortOrder: 3,
        },
        {
          title: "Yellow",
          artist: "Coldplay",
          spotifyUrl: "https://open.spotify.com/search/Coldplay%20Yellow",
          youtubeUrl: "https://www.youtube.com/results?search_query=Coldplay+Yellow",
          description: "For every sky that painted itself just for me ✨",
          sortOrder: 4,
        },
      ],
    });
    console.log("Songs seeded");
  }

  console.log("Seed complete!");
  await db.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
