import type { Metadata } from "next";
import {
  Amiri,
  Crimson_Pro,
  Hind_Siliguri,
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  Noto_Naskh_Arabic,
  Noto_Serif_Bengali,
} from "next/font/google";
import "./globals.css";

const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-ui",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const notoSerifBengali = Noto_Serif_Bengali({
  variable: "--font-bn-serif",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
});

const hindSiliguri = Hind_Siliguri({
  variable: "--font-bn-sans",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
});

const amiri = Amiri({
  variable: "--font-ar-amiri",
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
});

const notoNaskhArabic = Noto_Naskh_Arabic({
  variable: "--font-ar-naskh",
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700"],
});

const crimsonPro = Crimson_Pro({
  variable: "--font-en-serif",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});

export const metadata: Metadata = {
  title: "BD Exam Paper Studio",
  description:
    "Compose, dictate, scan, and export Bangladeshi school and madrasah exam papers (Classes 6–12) in Bangla, English, and Arabic RTL.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${ibmPlexSans.variable} ${ibmPlexMono.variable} ${notoSerifBengali.variable} ${hindSiliguri.variable} ${amiri.variable} ${notoNaskhArabic.variable} ${crimsonPro.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#f5f4f0] text-[#1a1917] font-sans">
        {children}
      </body>
    </html>
  );
}
