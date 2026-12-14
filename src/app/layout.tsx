import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-sans/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/600.css";
import "./globals.css";
import { CommandPalette } from "@/components/CommandPalette";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ThemeProvider } from "@/components/ThemeProvider";
import { buildCanonicalUrl, SITE_CONFIG } from "@/config/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  title: {
    default: `${SITE_CONFIG.name} — Privacy-First Developer Formatting Workbench`,
    template: `%s | ${SITE_CONFIG.name}`,
  },
  description: SITE_CONFIG.description,
  applicationName: SITE_CONFIG.name,
  keywords: [
    "Unfuzz",
    "developer tools",
    "sql formatter",
    "json formatter",
    "xml formatter",
    "url encoder",
    "client-side formatter",
    "privacy-first dev tools",
  ],
  alternates: {
    canonical: buildCanonicalUrl("/"),
  },
  openGraph: {
    type: "website",
    siteName: SITE_CONFIG.name,
    title: `${SITE_CONFIG.name} — Privacy-First Developer Formatting Workbench`,
    description: SITE_CONFIG.description,
    url: buildCanonicalUrl("/"),
  },
  twitter: {
    card: "summary",
    title: `${SITE_CONFIG.name} — Privacy-First Developer Formatting Workbench`,
    description: SITE_CONFIG.description,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#131417" },
    { media: "(prefers-color-scheme: light)", color: "#f7f6f5" },
  ],
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("unfuzz-theme");if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;}}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <ThemeProvider>
          <Header />
          <CommandPalette />
          <main className="app-main">{children}</main>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
