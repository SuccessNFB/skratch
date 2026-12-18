import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { headers } from "next/headers";
import { Instrument_Serif, Inter as FontSans, Newsreader } from "next/font/google";
import AppShell from "@/components/AppShell";
import { AppOverlays } from "@/components/AppOverlays";
import DialogProvider from "@/components/DialogProvider";
import { DemoProvider } from "@/components/demo/DemoProvider";
import { brandDisplay } from "@/components/brand/font";
import { THEME_INIT_SCRIPT, ThemeProvider } from "@/components/theme/ThemeProvider";
import { ToastProvider } from "@/components/ui/toast-provider";
import { JsonLd } from "@/components/seo/JsonLd";
import { getDemoIdentity } from "@/lib/demo/identity";
import { isDemoMode } from "@/lib/demo/mode";
import { publicUrl } from "@/lib/publicUrl";
import { siteStructuredData } from "@/lib/seo/structured-data";
import { TITLE_TEMPLATE, withBrand } from "@/lib/seo/metaTitle";
import { DEFAULT_LOCALE, getLocaleMeta, isLocaleCode, LOCALE_HEADER, type LocaleCode } from "@/lib/i18n/locales";
import "./globals.css";

const fontSans = FontSans({
  subsets: ["latin"],
  variable: "--font-sans-inter",
});

const fontSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-instrument-serif-next",
});

// The editorial face of the landing hero. Self-hosted by next/font: no
// render-blocking request to fonts.googleapis.com, no third-party font CSS.
const fontNewsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf7" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0705" },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  // DEMO_MODE is a runtime setting of the deployment, not of the build.
  await connection();
  return {
    metadataBase: new URL(publicUrl("/")),
    title: {
      default: withBrand("Prospection pour cabinets de recrutement"),
      template: TITLE_TEMPLATE,
    },
    description:
      "Prospection commerciale et suivi des mandats pour les cabinets de recrutement et les chasseurs de têtes",
    // A private workspace behind sign-in stays out of search. The public demo
    // must be readable, by search engines and by AI assistants alike.
    robots: isDemoMode() ? { index: true, follow: true } : { index: false, follow: false },
    // The favicon is src/app/icon.svg and apple-icon.png (Next's file convention):
    // the brand tile, which reads on light and dark tabs alike.
  };
}

export default async function RootLayout({
  children,
  modal,
}: Readonly<{
  children: React.ReactNode;
  /** Pop-ups with their own URL — today only Settings (src/app/@modal). */
  modal: React.ReactNode;
}>) {
  // DEMO_MODE is a runtime setting of the deployment, not of the build: read
  // it per request, never baked into a prerendered page.
  await connection();
  const demo = isDemoMode();
  const requestHeaders = await headers();
  const headerLocale = requestHeaders.get(LOCALE_HEADER);
  const locale: LocaleCode = headerLocale && isLocaleCode(headerLocale) ? headerLocale : DEFAULT_LOCALE;
  const localeMeta = getLocaleMeta(locale);
  // The demo's workspace block shows the visitor, not the seeded demo user.
  const identity = demo ? await getDemoIdentity() : null;

  // Theme: data-theme="light" is the server default. THEME_INIT_SCRIPT runs
  // before paint and switches <html> to the stored choice (light, dark, or the
  // OS preference) — the `.dark` token block in globals.css does the rest —
  // and ThemeProvider keeps it in sync after hydration. data-theme also stops
  // the OS-preference dark block from applying on its own.
  //
  // suppressHydrationWarning: that script, and the call-recorder extension
  // (data-agentsdr-recorder, RECORDER_INSTALLED_ATTRIBUTE in
  // src/lib/calls/contract.ts), change <html> attributes before React loads.
  // It covers this element's own attributes only, not its children.
  return (
    <html
      lang={localeMeta.htmlLang}
      dir={localeMeta.dir}
      data-theme="light"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${fontSans.variable} ${fontSerif.variable} ${fontNewsreader.variable} ${brandDisplay.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        {demo ? <JsonLd data={siteStructuredData(locale)} /> : null}
      </head>
      <body className="min-h-full flex flex-col bg-bg-white-0 text-text-strong-950">
        <ThemeProvider>
          <ToastProvider>
            <DialogProvider>
              <DemoProvider enabled={demo} identity={identity}>
                <AppShell>{children}</AppShell>
                {modal}
                {/* App-only floating UI, split out of the marketing bundle. */}
                <AppOverlays />
              </DemoProvider>
            </DialogProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
