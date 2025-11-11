"use client";

import { useEffect, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import {
  UserIcon,
  LogOutIcon,
  UploadIcon,
  ShieldCheckIcon,
  SunIcon,
  MoonIcon,
  MonitorIcon,
  CompassIcon,
  LayoutGridIcon,
  SearchIcon,
} from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "./ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "./ui/dropdown-menu";
import { useTheme } from "./ThemeProvider";
import { Skeleton } from "./ui/skeleton";

interface UserInfo {
  id: string;
  email: string;
  username: string;
  name: string | null;
  avatar: string | null;
  bio: string | null;
  role: string;
}

export default function AvatarDropdownMenu() {
  const { data: session, status } = useSession();
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    if (status === "authenticated" && session?.user) {
      fetch("/api/users/me")
        .then((res) => res.json())
        .then((data) => {
          setUserInfo(data);
          setLoading(false);
        })
        .catch((err) => {
          console.error("Error fetching user info:", err);
          setLoading(false);
        });
    } else if (status === "unauthenticated") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false);
    }
  }, [session, status]);

  // Don't render if not authenticated
  if (status === "loading" || loading) {
    return (
      <Avatar className="cursor-pointer">
        <AvatarFallback>
          <Skeleton key="avatar-skeleton" className="w-4 h-4 rounded-full" />
        </AvatarFallback>
      </Avatar>
    );
  }

  if (!session || !userInfo) {
    return null;
  }

  const isAdmin =
    userInfo.role === "OWNER" ||
    userInfo.role === "SENIOR_DEVELOPER" ||
    userInfo.role === "DEVELOPER" ||
    userInfo.role === "ADMIN";

  const getInitials = (name: string | null, username: string) => {
    if (name) {
      return name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
    }
    return username.slice(0, 2).toUpperCase();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Avatar className="cursor-pointer hover:ring-2 hover:ring-green-500 dark:hover:ring-green-400 transition-all">
          {userInfo.avatar ? (
            <AvatarImage
              src={userInfo.avatar}
              alt={userInfo.name || userInfo.username}
            />
          ) : null}
          <AvatarFallback className="bg-green-600 dark:bg-green-700 text-white">
            {getInitials(userInfo.name, userInfo.username)}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-56 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700"
      >
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none text-gray-900 dark:text-gray-100">
              {userInfo.name || userInfo.username}
            </p>
            <p className="text-xs leading-none text-gray-500 dark:text-gray-400">
              @{userInfo.username}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-gray-200 dark:bg-gray-700" />

        {/* Mobile Navigation - Only visible on mobile */}
        <div className="md:hidden">
          <DropdownMenuItem
            asChild
            className="cursor-pointer text-gray-900 dark:text-gray-100 focus:bg-gray-100 dark:focus:bg-gray-700"
          >
            <Link href="/explore">
              <CompassIcon className="w-4 h-4 mr-2" />
              Explore
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem
            asChild
            className="cursor-pointer text-gray-900 dark:text-gray-100 focus:bg-gray-100 dark:focus:bg-gray-700"
          >
            <Link href="/categories">
              <LayoutGridIcon className="w-4 h-4 mr-2" />
              Categories
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem
            asChild
            className="cursor-pointer text-gray-900 dark:text-gray-100 focus:bg-gray-100 dark:focus:bg-gray-700"
          >
            <Link href="/search">
              <SearchIcon className="w-4 h-4 mr-2" />
              Search
            </Link>
          </DropdownMenuItem>

          <DropdownMenuSeparator className="bg-gray-200 dark:bg-gray-700" />
        </div>

        <DropdownMenuItem
          asChild
          className="cursor-pointer text-gray-900 dark:text-gray-100 focus:bg-gray-100 dark:focus:bg-gray-700"
        >
          <Link href={`/profile/${userInfo.username}`}>
            <UserIcon className="w-4 h-4 mr-2" />
            Profile
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem
          asChild
          className="cursor-pointer text-gray-900 dark:text-gray-100 focus:bg-gray-100 dark:focus:bg-gray-700"
        >
          <Link href="/upload">
            <UploadIcon className="w-4 h-4 mr-2" />
            Upload Wallpaper
          </Link>
        </DropdownMenuItem>

        <div className="sm:hidden">
          <DropdownMenuSeparator className="bg-gray-200 dark:bg-gray-700" />

          <DropdownMenuSub>
            <DropdownMenuSubTrigger
              id="chickenNuggetFuck"
              className="cursor-pointer text-gray-900 dark:text-gray-100 focus:bg-gray-100 dark:focus:bg-gray-700 dark:data-[state=open]:bg-gray-700"
            >
              {theme === "system" ? (
                <MonitorIcon className="w-4 h-4 mr-2" />
              ) : theme === "dark" ? (
                <MoonIcon className="w-4 h-4 mr-2" />
              ) : (
                <SunIcon className="w-4 h-4 mr-2" />
              )}
              <span>Theme</span>
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <DropdownMenuItem
                onClick={() => setTheme("light")}
                className="cursor-pointer text-gray-900 dark:text-gray-100 focus:bg-gray-100 dark:focus:bg-gray-700"
              >
                <SunIcon className="w-4 h-4 mr-2" />
                Light
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setTheme("dark")}
                className="cursor-pointer text-gray-900 dark:text-gray-100 focus:bg-gray-100 dark:focus:bg-gray-700"
              >
                <MoonIcon className="w-4 h-4 mr-2" />
                Dark
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setTheme("system")}
                className="cursor-pointer text-gray-900 dark:text-gray-100 focus:bg-gray-100 dark:focus:bg-gray-700"
              >
                <MonitorIcon className="w-4 h-4 mr-2" />
                System
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </div>

        {isAdmin && (
          <>
            <DropdownMenuSeparator className="bg-gray-200 dark:bg-gray-700" />
            <DropdownMenuItem
              asChild
              className="cursor-pointer focus:bg-gray-100 dark:focus:bg-gray-700"
            >
              <Link href="/admin">
                <ShieldCheckIcon className="w-4 h-4 mr-2 text-red-500 dark:text-red-400" />
                <span className="text-red-600 dark:text-red-400">
                  Admin Panel
                </span>
              </Link>
            </DropdownMenuItem>
          </>
        )}

        <DropdownMenuSeparator className="bg-gray-200 dark:bg-gray-700" />

        <DropdownMenuItem
          className="cursor-pointer text-red-600 dark:text-red-400 focus:text-red-600 dark:focus:text-red-400 focus:bg-gray-100 dark:focus:bg-gray-700"
          onClick={() => signOut({ callbackUrl: "/" })}
        >
          <LogOutIcon className="w-4 h-4 mr-2" />
          Sign Out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
