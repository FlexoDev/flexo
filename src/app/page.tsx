"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";
import WallpaperCard from "@/components/WallpaperCard";
import WallpaperSkeleton from "@/components/WallpaperSkeleton";
import { ChevronDownIcon } from "@heroicons/react/24/outline";

interface Wallpaper {
  id: string;
  title: string;
  imageUrl: string;
  category: string;
  width: number;
  height: number;
  user: {
    id: string;
    username: string;
    name: string | null;
    avatar: string | null;
    role: string;
  };
  _count: {
    likes: number;
    comments: number;
    downloadRecords: number;
  };
  isLiked?: boolean;
}

interface Stats {
  totalWallpapers: number;
  totalUsers: number;
}

export default function Home() {
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [stats, setStats] = useState<Stats>({
    totalWallpapers: 0,
    totalUsers: 0,
  });
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch recent wallpapers
    fetch("/api/wallpapers?limit=8")
      .then((res) => res.json())
      .then((data) => {
        setWallpapers(data.wallpapers);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching wallpapers:", err);
        setLoading(false);
      });

    // Fetch public stats
    fetch("/api/stats")
      .then((res) => res.json())
      .then((data) =>
        setStats({
          totalWallpapers: data.totalWallpapers,
          totalUsers: data.totalUsers,
        }),
      )
      .catch((err) => console.error("Error fetching stats:", err));
  }, []);

  const categories = [
    "Nature",
    "Abstract",
    "Animals",
    "Space",
    "Architecture",
    "Technology",
    "Art",
    "Minimalist",
  ];

  const faqs = [
    {
      question: "Are the wallpapers free?",
      answer: "Yes! All wallpapers are completely free to download and use.",
    },
    {
      question: "Can I upload my own wallpapers?",
      answer:
        "Absolutely! Create an account and start uploading your own wallpapers to share with the community.",
    },
    {
      question: "Are wallpapers high resolution?",
      answer:
        "All images are high resolution, optimized for mobile and desktop screens. We support various resolutions to fit any device.",
    },
    {
      question: "Do I need an account to download?",
      answer:
        "No account needed! You can browse and download any wallpaper freely. An account is only required to upload wallpapers or interact with the community.",
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Hero Section with clean green design */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-linear-to-br from-emerald-500 via-green-600 to-teal-600 dark:from-emerald-700 dark:via-green-800 dark:to-teal-800"></div>
        <div className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-white dark:bg-gray-200 rounded-full mix-blend-overlay filter blur-3xl opacity-10 animate-pulse"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-300 dark:bg-emerald-400 rounded-full mix-blend-overlay filter blur-3xl opacity-10 animate-pulse animation-delay-1000"></div>
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-32 text-center">
          <h1 className="text-5xl md:text-7xl font-extrabold text-white mb-6">
            Explore Stunning Wallpapers
          </h1>
          <p className="text-xl md:text-2xl mb-10 text-green-50 dark:text-green-100 max-w-3xl mx-auto">
            Awesome wallpapers for your desktop and mobile devices. Upgrade your
            device experience with these wallpapers!
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link
              href="/explore"
              className="px-8 py-4 bg-white dark:bg-gray-800 text-green-600 dark:text-green-400 rounded-lg font-bold text-lg shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300"
            >
              Browse Wallpapers
            </Link>
            <Link
              href="/upload"
              className="px-8 py-4 bg-green-700 dark:bg-green-800 text-white rounded-lg font-bold text-lg border-2 border-white/30 hover:bg-green-800 dark:hover:bg-green-700 transform hover:-translate-y-1 transition-all duration-300 shadow-xl"
            >
              Upload Wallpaper
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl p-8 text-center transform hover:-translate-y-1 transition-all duration-300 border border-gray-100 dark:border-gray-700">
            <div className="w-16 h-16 bg-linear-to-br from-emerald-500 to-green-600 dark:from-emerald-600 dark:to-green-700 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
              <svg
                className="w-8 h-8 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
            <h3 className="text-xl font-bold mb-3 text-gray-900 dark:text-gray-100">
              High Resolution
            </h3>
            <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
              Optimized for desktop and mobile with stunning clarity
            </p>
          </div>

          <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl p-8 text-center transform hover:-translate-y-1 transition-all duration-300 border border-gray-100 dark:border-gray-700">
            <div className="w-16 h-16 bg-linear-to-br from-emerald-500 to-green-600 dark:from-emerald-600 dark:to-green-700 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
              <svg
                className="w-8 h-8 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
                />
              </svg>
            </div>
            <h3 className="text-xl font-bold mb-3 text-gray-900 dark:text-gray-100">
              Unique Collections
            </h3>
            <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
              These wallpapers never touched the internet before
            </p>
          </div>

          <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl p-8 text-center transform hover:-translate-y-1 transition-all duration-300 border border-gray-100 dark:border-gray-700">
            <div className="w-16 h-16 bg-linear-to-br from-emerald-500 to-green-600 dark:from-emerald-600 dark:to-green-700 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
              <svg
                className="w-8 h-8 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
            </div>
            <h3 className="text-xl font-bold mb-3 text-gray-900 dark:text-gray-100">
              Fast Browsing
            </h3>
            <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
              Quick searching and fast downloads so you have no issues
            </p>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-linear-to-br from-emerald-600 to-green-600 dark:from-emerald-700 dark:to-green-700 rounded-2xl shadow-xl p-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-center">
            <div className="transform hover:scale-105 transition-transform">
              <h3 className="text-5xl md:text-6xl font-extrabold text-white mb-2">
                {stats.totalWallpapers > 99 ? <>99+</> : stats.totalWallpapers}
              </h3>
              <p className="text-xl text-green-50 dark:text-green-100 font-medium">
                Wallpapers
              </p>
            </div>
            <div className="transform hover:scale-105 transition-transform">
              <h3 className="text-5xl md:text-6xl font-extrabold text-white mb-2">
                {stats.totalUsers > 99 ? <>99+</> : stats.totalUsers}
              </h3>
              <p className="text-xl text-green-50 dark:text-green-100 font-medium">
                Members
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <h2 className="text-4xl font-bold text-center mb-12 text-gray-900 dark:text-gray-100">
          Browse by Category
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
          {categories.map((category) => (
            <Link
              key={category}
              href={`/categories/${category.toLowerCase()}`}
              className="group bg-white dark:bg-gray-800 rounded-lg shadow-md hover:shadow-lg p-6 text-center transform hover:-translate-y-1 transition-all duration-300 border border-gray-100 dark:border-gray-700 hover:border-green-500 dark:hover:border-green-600"
            >
              <span className="text-gray-800 dark:text-gray-200 font-semibold group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors">
                {category}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent Wallpapers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex justify-between items-center mb-12">
          <h2 className="text-4xl font-bold text-gray-900 dark:text-gray-100">
            Recent Wallpapers
          </h2>
          <Link
            href="/explore"
            className="text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300 font-bold text-lg flex items-center gap-2 group"
          >
            View All
            <svg
              className="w-5 h-5 group-hover:translate-x-1 transition-transform"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 8l4 4m0 0l-4 4m4-4H3"
              />
            </svg>
          </Link>
        </div>

        {wallpapers.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {wallpapers.map((wallpaper, index) => (
              <WallpaperCard
                key={wallpaper.id}
                {...wallpaper}
                priority={index < 4} // Prioritize first 4 images for LCP
              />
            ))}
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <WallpaperSkeleton key={i} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700">
            <p className="text-gray-500 dark:text-gray-400 text-lg mb-6">
              No wallpapers yet. Be the first to upload!
            </p>
            <Link
              href="/upload"
              className="inline-block px-8 py-4 bg-linear-to-r from-emerald-600 to-green-600 dark:from-emerald-700 dark:to-green-700 text-white rounded-lg font-bold hover:shadow-xl transform hover:-translate-y-1 transition-all"
            >
              Upload Wallpaper
            </Link>
          </div>
        )}
      </section>

      {/* FAQ */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <h2 className="text-4xl font-bold text-center mb-12 text-gray-900 dark:text-gray-100">
          Frequently Asked Questions
        </h2>
        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <div
              key={index}
              className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden border border-gray-100 dark:border-gray-700 hover:border-green-500 dark:hover:border-green-600 transition-all"
            >
              <button
                onClick={() => setOpenFaq(openFaq === index ? null : index)}
                className="w-full px-6 py-5 text-left flex justify-between items-center hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <span className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  {faq.question}
                </span>
                <ChevronDownIcon
                  className={`w-6 h-6 text-green-600 dark:text-green-400 transition-transform duration-300 ${
                    openFaq === index ? "rotate-180" : ""
                  }`}
                />
              </button>
              <div
                className={`transition-all duration-300 ease-in-out overflow-hidden ${
                  openFaq === index
                    ? "max-h-96 opacity-100"
                    : "max-h-0 opacity-0"
                }`}
              >
                <div className="px-6 pb-5 text-gray-600 dark:text-gray-400 leading-relaxed border-t border-gray-100 dark:border-gray-700 pt-4">
                  {faq.answer}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-linear-to-br from-gray-900 to-gray-800 dark:from-gray-950 dark:to-gray-900 text-white mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            {/* Logo and Description */}
            <div className="col-span-1 md:col-span-2">
              <Image
                src="/FLEXO_logo.png"
                alt="FLEXO Logo"
                width={150}
                height={60}
                className="mb-4 brightness-0 invert"
              />
              <p className="text-gray-300 dark:text-gray-400 text-sm leading-relaxed">
                Discover and share stunning wallpapers with our community.
                High-resolution images for every device.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h3 className="font-bold text-lg mb-4">Quick Links</h3>
              <ul className="space-y-2">
                <li>
                  <Link
                    href="/explore"
                    className="text-gray-300 dark:text-gray-400 hover:text-green-400 dark:hover:text-green-300 transition-colors"
                  >
                    Explore
                  </Link>
                </li>
                <li>
                  <Link
                    href="/categories"
                    className="text-gray-300 dark:text-gray-400 hover:text-green-400 dark:hover:text-green-300 transition-colors"
                  >
                    Categories
                  </Link>
                </li>
                <li>
                  <Link
                    href="/upload"
                    className="text-gray-300 dark:text-gray-400 hover:text-green-400 dark:hover:text-green-300 transition-colors"
                  >
                    Upload
                  </Link>
                </li>
                <li>
                  <Link
                    href="/search"
                    className="text-gray-300 dark:text-gray-400 hover:text-green-400 dark:hover:text-green-300 transition-colors"
                  >
                    Search
                  </Link>
                </li>
              </ul>
            </div>

            {/* Community */}
            <div>
              <h3 className="font-bold text-lg mb-4">Community</h3>
              <ul className="space-y-2">
                <li>
                  <a
                    href="https://discord.gg/flexo"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-300 dark:text-gray-400 hover:text-green-400 dark:hover:text-green-300 transition-colors"
                  >
                    Discord
                  </a>
                </li>
                <li>
                  <Link
                    href="/login"
                    className="text-gray-300 dark:text-gray-400 hover:text-green-400 dark:hover:text-green-300 transition-colors"
                  >
                    Login
                  </Link>
                </li>
                <li>
                  <Link
                    href="/register"
                    className="text-gray-300 dark:text-gray-400 hover:text-green-400 dark:hover:text-green-300 transition-colors"
                  >
                    Sign Up
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="border-t border-gray-700 dark:border-gray-800 pt-8 text-center">
            <p className="text-gray-400 dark:text-gray-500 text-sm mb-2">
              &copy; 2025 FLEXO. All rights reserved.
            </p>
            <p className="text-gray-500 dark:text-gray-600 text-xs">
              This is the official FLEXO Website
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
