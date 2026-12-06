import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Smart AI — Intelligent Chat Workspace",
  description:
    "Modern multi-model AI workspace with clean Apple aesthetics, AMOLED dark mode, liquid glassmorphism, and real-time streaming.",
  icons: {
    icon: "https://i.ibb.co.com/4nMTc0yY/20261206-223629.png",
    shortcut: "https://i.ibb.co.com/4nMTc0yY/20261206-223629.png",
    apple: "https://i.ibb.co.com/4nMTc0yY/20261206-223629.png",
  },
  openGraph: {
    title: "Smart AI — Intelligent Chat Workspace",
    description:
      "Multi-model AI chat workspace powered by 27+ models with real-time streaming and file attachments.",
    images: [
      {
        url: "https://i.ibb.co.com/ymWKBzdM/file-00000000f1d0821187e408cf49677feb.png",
        width: 1200,
        height: 630,
        alt: "Smart AI Logo",
      },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

const themeInitScript = `
  (function() {
    try {
      var raw = localStorage.getItem("avetaar_ai_settings_v1");
      var s = raw ? JSON.parse(raw) : {};
      var t = s.theme === "light" ? "light" : "amoled";
      var el = document.documentElement;
      el.setAttribute("data-theme", t);
      if (t === "amoled") el.classList.add("dark");
      else el.classList.remove("dark");
      if (s.bubble) el.setAttribute("data-bubble", s.bubble);
      if (s.glass !== undefined) el.setAttribute("data-glass", String(s.glass));
      if (s.font !== undefined) el.setAttribute("data-font", String(s.font));
      if (s.motion) el.setAttribute("data-motion", s.motion);
      if (s.width) el.setAttribute("data-width", s.width);
      if (s.compactSide) el.setAttribute("data-compact", "1");
    } catch (e) {}
  })();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="amoled"
      className={`dark ${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="antialiased selection:bg-[#007AFF]/25 dark:selection:bg-[#0A84FF]/30">
        {children}
      </body>
    </html>
  );
}
