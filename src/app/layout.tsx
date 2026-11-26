import type { Metadata } from "next";
import { Playfair_Display, Cormorant_Garamond, Dancing_Script, Poppins } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const dancing = Dancing_Script({
  variable: "--font-dancing",
  subsets: ["latin"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Kamaliya Diaries — A Little World Full of Memories",
  description:
    "Kamali's personal 3D diary. A little world full of memories, dreams and feelings. Loving the way I am 💗",
  keywords: ["Kamaliya Diaries", "personal diary", "memories", "scrapbook", "Kamali"],
  authors: [{ name: "Kamali" }],
  openGraph: {
    title: "Kamaliya Diaries",
    description: "A little world full of memories, dreams and feelings. 🦋",
    siteName: "Kamaliya Diaries",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${playfair.variable} ${cormorant.variable} ${dancing.variable} ${poppins.variable} antialiased`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
