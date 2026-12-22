import type { Metadata, Viewport } from "next";
import { Anton, Inter, Kaushan_Script, Great_Vibes, Pacifico, Yellowtail, Abril_Fatface, Permanent_Marker, Satisfy, Lobster, Parisienne, Sacramento, Playfair_Display, Caveat } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Cover title fonts: one per model, so every model's covers look like hers.
const c1 = Kaushan_Script({ variable: "--font-c1", subsets: ["latin"], weight: "400", preload: false });
const c2 = Great_Vibes({ variable: "--font-c2", subsets: ["latin"], weight: "400", preload: false });
const c3 = Pacifico({ variable: "--font-c3", subsets: ["latin"], weight: "400", preload: false });
const c4 = Yellowtail({ variable: "--font-c4", subsets: ["latin"], weight: "400", preload: false });
const c5 = Abril_Fatface({ variable: "--font-c5", subsets: ["latin"], weight: "400", preload: false });
const c6 = Permanent_Marker({ variable: "--font-c6", subsets: ["latin"], weight: "400", preload: false });
const c7 = Satisfy({ variable: "--font-c7", subsets: ["latin"], weight: "400", preload: false });
const c8 = Lobster({ variable: "--font-c8", subsets: ["latin"], weight: "400", preload: false });
const c9 = Parisienne({ variable: "--font-c9", subsets: ["latin"], weight: "400", preload: false });
const c10 = Sacramento({ variable: "--font-c10", subsets: ["latin"], weight: "400", preload: false });
const c11 = Playfair_Display({ variable: "--font-c11", subsets: ["latin"], weight: "700", style: "italic", preload: false });
const c12 = Caveat({ variable: "--font-c12", subsets: ["latin"], weight: "700", preload: false });

const anton = Anton({
  variable: "--font-anton",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "AI MODEL AGENCY",
  description:
    "Stories, shorts and chat with fictional, AI-generated adult characters. 18+ only.",
  applicationName: "AI MODEL AGENCY",
  other: {
    "claude:search":
      "An 18+ app of fictional, AI-generated adult characters: moving story covers, a swipe-up feed of short clips, a profile for each girl and AI chat with suggested replies. Its owner also gets a private studio for building personas, prompts and story arcs. Clean white, black and champagne-gold look.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FFFFFF",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${anton.variable} ${c1.variable} ${c2.variable} ${c3.variable} ${c4.variable} ${c5.variable} ${c6.variable} ${c7.variable} ${c8.variable} ${c9.variable} ${c10.variable} ${c11.variable} ${c12.variable} antialiased`}>{children}</body>
    </html>
  );
}
