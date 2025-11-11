import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import AuthProvider from "@/components/AuthProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ToastProvider } from "@/components/ToastProvider";
import Footer from "@/components/Footer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FLEXO",
  description:
    "Upload, download, and share stunning wallpapers with the community",
  authors: [
    { name: "Killer88967", url: "https://killerportfolio.vercel.app" },
    { name: "Cooper", url: "https://cooper55555.github.io/Cooper" },
  ],
  // // 🖼️ Open Graph (Discord, Facebook, etc.)
  // openGraph: {
  //   title: "FLEXO – Share Stunning Wallpapers",
  //   description:
  //     "Upload, download, and explore high-quality wallpapers from the FLEXO community.",
  //   url: "https://flexo-neon.vercel.app",
  //   siteName: "FLEXO",
  //   images: [
  //     {
  //       url: "/FLEXO_logo.png",
  //       width: 1200,
  //       height: 630,
  //       alt: "FLEXO wallpaper showcase",
  //     },
  //   ],
  //   locale: "en_US",
  //   alternateLocale: "nl-NL",
  //   type: "website",
  //   emails: ["flexodevs@gmail.com"],
  // },
  // // 🐦 Twitter card (for Twitter/X embeds)
  // twitter: {
  //   card: "summary_large_image",
  //   title: "FLEXO – Share Stunning Wallpapers",
  //   description:
  //     "Upload, download, and explore high-quality wallpapers from the FLEXO community.",
  //   creator: "@Killer88967", // optional, your Twitter handle
  //   images: ["/FLEXO_logo.png"],
  // },
  // 🧠 Optional additional metadata
  keywords: [
    "wallpapers",
    "FLEXO",
    "community",
    "downloads",
    "uploads",
    "aesthetic",
  ],
  category: "Community",
  metadataBase: new URL("https://flexo-neon.vercel.app"),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider>
          <AuthProvider>
            <ToastProvider>
              <Navbar />
              {children}
              <Footer />
            </ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
