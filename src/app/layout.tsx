import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { getLocale } from "@/lib/locale";
import { getDictionary } from "@/lib/i18n";
import { ToastProvider } from "@/components/toast-provider";

const poppins = localFont({
  src: [
    { path: "../../public/fonts/poppins-400-latin.woff2", weight: "400" },
    { path: "../../public/fonts/poppins-500-latin.woff2", weight: "500" },
    { path: "../../public/fonts/poppins-600-latin.woff2", weight: "600" },
    { path: "../../public/fonts/poppins-700-latin.woff2", weight: "700" },
    { path: "../../public/fonts/poppins-800-latin.woff2", weight: "800" },
  ],
  variable: "--font-poppins",
  display: "swap",
});

const montserrat = localFont({
  src: "../../public/fonts/montserrat-500-700-latin.woff2",
  weight: "500 700",
  variable: "--font-montserrat",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "RaulFlix",
    template: "%s | RaulFlix",
  },
  description: "Tracker pessoal de filmes de Nicolas & Ester.",
  applicationName: "RaulFlix",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "RaulFlix",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0d12",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  return (
    <html lang={locale} className={`${poppins.variable} ${montserrat.variable}`}>
      <body className="min-h-screen bg-[#0a0d12] text-[#f3f1ec] antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}

