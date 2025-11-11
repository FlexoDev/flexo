"use client";

import Link from "next/link";
import Image from "next/image";
import { useSession, signOut } from "next-auth/react";
import { useState, useEffect, useRef } from "react";
import {
  ComputerDesktopIcon,
  SunIcon,
  MoonIcon,
} from "@heroicons/react/24/outline";
import { useTheme } from "./ThemeProvider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function Navbar() {
  const { data: session } = useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [fetchedRole, setFetchedRole] = useState<string | null>(null);
  const hasCheckedRole = useRef(false);
  const { theme, setTheme, mounted } = useTheme();

  // Get username from session
  const username = session?.user?.username;

  // Use fetched role if available (fresher data), otherwise fall back to session role
  const userRole = fetchedRole || session?.user?.role;

  // Fetch role from API only if not in session (fallback for old sessions)
  useEffect(() => {
    if (session?.user?.email && !session?.user?.role && !fetchedRole) {
      fetch("/api/users/me")
        .then((res) => res.json())
        .then((data) => {
          setFetchedRole(data.role);
        })
        .catch(() => {
          setFetchedRole(null);
        });
    }
  }, [session, fetchedRole]);

  // Also fetch role even if it exists in session to ensure it's up to date
  // But only run once per session using a ref
  useEffect(() => {
    if (session?.user?.email && !hasCheckedRole.current) {
      hasCheckedRole.current = true;
      fetch("/api/users/me")
        .then((res) => res.json())
        .then((data) => {
          if (data.role && data.role !== session?.user?.role) {
            setFetchedRole(data.role);
          }
        })
        .catch(() => {
          // Ignore errors
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.email]); // Only depend on email to avoid infinite loop

  return (
    <nav className="bg-white dark:bg-gray-900 shadow-lg border-b border-gray-200 dark:border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="flex items-center space-x-3">
              <Image
                src="/FLEXO_logo.png"
                alt="FLEXO Logo"
                width={120}
                height={48}
                className="h-10 w-auto"
                priority
              />
            </Link>
            <div className="hidden md:ml-10 md:flex md:space-x-8">
              <Link
                href="/explore"
                className="text-gray-900 dark:text-gray-100 hover:text-green-600 dark:hover:text-green-400 px-3 py-2 text-sm font-medium"
              >
                Explore
              </Link>
              <Link
                href="/categories"
                className="text-gray-900 dark:text-gray-100 hover:text-green-600 dark:hover:text-green-400 px-3 py-2 text-sm font-medium"
              >
                Categories
              </Link>
              <Link
                href="/search"
                className="text-gray-900 dark:text-gray-100 hover:text-green-600 dark:hover:text-green-400 px-3 py-2 text-sm font-medium"
              >
                Search
              </Link>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* Theme Selector Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                  aria-label="Select theme"
                >
                  {!mounted ? (
                    // During SSR and before hydration, always show system icon to avoid mismatch
                    <ComputerDesktopIcon className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                  ) : theme === "system" ? (
                    <ComputerDesktopIcon className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                  ) : theme === "dark" ? (
                    <MoonIcon className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                  ) : (
                    <SunIcon className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem
                  onClick={() => setTheme("light")}
                  className="cursor-pointer"
                >
                  <SunIcon className="w-4 h-4 mr-2" />
                  <span>Light</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setTheme("dark")}
                  className="cursor-pointer"
                >
                  <MoonIcon className="w-4 h-4 mr-2" />
                  <span>Dark</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setTheme("system")}
                  className="cursor-pointer"
                >
                  <ComputerDesktopIcon className="w-4 h-4 mr-2" />
                  <span>System</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {session ? (
              <>
                <Link
                  href="/upload"
                  className="hidden md:block bg-green-600 dark:bg-green-700 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-green-700 dark:hover:bg-green-600"
                >
                  Upload
                </Link>
                {(userRole === "OWNER" ||
                  userRole === "SENIOR_DEVELOPER" ||
                  userRole === "DEVELOPER" ||
                  userRole === "ADMIN") && (
                  <Link
                    href="/admin"
                    className="hidden md:block text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 px-3 py-2 text-sm font-medium"
                  >
                    Admin
                  </Link>
                )}
                {username && (
                  <Link
                    href={`/profile/${username}`}
                    className="text-gray-900 dark:text-gray-100 hover:text-green-600 dark:hover:text-green-400 px-3 py-2 text-sm font-medium"
                  >
                    Profile
                  </Link>
                )}
                <button
                  onClick={() => {
                    void signOut({ callbackUrl: "/" });
                  }}
                  className="text-gray-900 dark:text-gray-100 hover:text-green-600 dark:hover:text-green-400 px-3 py-2 text-sm font-medium"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-gray-900 dark:text-gray-100 hover:text-green-600 dark:hover:text-green-400 px-3 py-2 text-sm font-medium"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="bg-green-600 dark:bg-green-700 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-green-700 dark:hover:bg-green-600"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-gray-900 dark:text-gray-100 hover:text-green-600 dark:hover:text-green-400"
            >
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                {mobileMenuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800">
          <div className="px-2 pt-2 pb-3 space-y-1">
            <Link
              href="/explore"
              className="block text-gray-900 dark:text-gray-100 hover:text-green-600 dark:hover:text-green-400 px-3 py-2 text-base font-medium"
            >
              Explore
            </Link>
            <Link
              href="/categories"
              className="block text-gray-900 dark:text-gray-100 hover:text-green-600 dark:hover:text-green-400 px-3 py-2 text-base font-medium"
            >
              Categories
            </Link>
            {session && (
              <Link
                href="/upload"
                className="block text-gray-900 dark:text-gray-100 hover:text-green-600 dark:hover:text-green-400 px-3 py-2 text-base font-medium"
              >
                Upload
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
