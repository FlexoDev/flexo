"use client";

import Link from "next/link";
import Image from "next/image";
import { useSession } from "next-auth/react";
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
import AvatarDropdownMenu from "./AvatarDropdownMenu";

export default function Navbar() {
  const { data: session } = useSession();
  const { theme, setTheme, mounted } = useTheme();

  // Get username from session
  const username = session?.user?.username;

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
                className="h-7 w-auto md:h-10 md:w-auto"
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
            {session ? (
              <div className="hidden md:block">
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
                  <DropdownMenuContent
                    align="end"
                    className="w-40 bg-white dark:bg-gray-800 text-black dark:text-white dark:border-gray-700"
                  >
                    <DropdownMenuItem
                      onClick={() => setTheme("light")}
                      className="cursor-pointer focus:bg-gray-100 dark:focus:bg-gray-700 dark:focus:text-white"
                    >
                      <SunIcon className="w-4 h-4 mr-2 text-gray-700 dark:text-gray-300" />
                      <span>Light</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setTheme("dark")}
                      className="cursor-pointer focus:bg-gray-100 dark:focus:bg-gray-700 dark:focus:text-white"
                    >
                      <MoonIcon className="w-4 h-4 mr-2 text-gray-700 dark:text-gray-300" />
                      <span>Dark</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setTheme("system")}
                      className="cursor-pointer focus:bg-gray-100 dark:focus:bg-gray-700 dark:focus:text-white"
                    >
                      <ComputerDesktopIcon className="w-4 h-4 mr-2 text-gray-700 dark:text-gray-300" />
                      <span>System</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : (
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
                <DropdownMenuContent
                  align="end"
                  className="w-40 bg-white dark:bg-gray-800 text-black dark:text-white dark:border-gray-700"
                >
                  <DropdownMenuItem
                    onClick={() => setTheme("light")}
                    className="cursor-pointer focus:bg-gray-100 dark:focus:bg-gray-700 dark:focus:text-white"
                  >
                    <SunIcon className="w-4 h-4 mr-2 text-gray-700 dark:text-gray-300" />
                    <span>Light</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setTheme("dark")}
                    className="cursor-pointer focus:bg-gray-100 dark:focus:bg-gray-700 dark:focus:text-white"
                  >
                    <MoonIcon className="w-4 h-4 mr-2 text-gray-700 dark:text-gray-300" />
                    <span>Dark</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setTheme("system")}
                    className="cursor-pointer focus:bg-gray-100 dark:focus:bg-gray-700 dark:focus:text-white"
                  >
                    <ComputerDesktopIcon className="w-4 h-4 mr-2 text-gray-700 dark:text-gray-300" />
                    <span>System</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {session ? (
              <>
                <AvatarDropdownMenu key={username} />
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
        </div>
      </div>
    </nav>
  );
}
