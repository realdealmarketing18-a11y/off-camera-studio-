import type { Metadata, Viewport } from "next";
import { Anton, Inter, Kaushan_Script } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const script = Kaushan_Script({
  variable: "--font-script",
  subsets: ["latin"],
  weight: "400",
});

const anton = Anton({
  variable: "--font-anton",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "OFF-CAMERA",
  description:
    "AI MODEL & VIRTUAL TALENT AGENCY. Talent without limits. Private studio for fictional adult AI personas.",
  applicationName: "OFF-CAMERA",
  other: {
    "claude:search":
      "A dark, phone-friendly studio for building fictional AI model personas: pick style, looks and personality, then get ready-to-paste image prompts, character cards and three-part story arcs. Works like a casting roster plus a prompt generator, with a neon-lime on black look.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0D0D10",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${anton.variable} ${script.variable} antialiased`}>{children}</body>
    </html>
  );
}
