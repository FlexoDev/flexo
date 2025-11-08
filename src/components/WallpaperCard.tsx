"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  HeartIcon,
  ArrowDownTrayIcon,
  ChatBubbleLeftIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";
import { HeartIcon as HeartSolidIcon } from "@heroicons/react/24/solid";
import { useState } from "react";
import RoleBadge from "./RoleBadge";

interface WallpaperCardProps {
  id: string;
  title: string;
  imageUrl: string;
  width: number;
  height: number;
  user: {
    id: string;
    username: string;
    name?: string | null;
    avatar?: string | null;
    role?: string;
  };
  _count: {
    likes: number;
    comments: number;
    downloadRecords?: number;
  };
  isLiked?: boolean;
  priority?: boolean; // For LCP optimization
  status?: string | null; // Review status
}

export default function WallpaperCard({
  id,
  title,
  imageUrl,
  width,
  height,
  user,
  _count,
  isLiked: initialIsLiked = false,
  priority = false,
  status,
}: WallpaperCardProps) {
  const [isLiked, setIsLiked] = useState(initialIsLiked);
  const [likes, setLikes] = useState(_count.likes);
  const router = useRouter();

  const handleCardClick = () => {
    router.push(`/wallpaper/${id}`);
  };

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const res = await fetch(`/api/wallpapers/${id}/like`, {
        method: "POST",
      });
      const data = await res.json();
      setIsLiked(data.liked);
      setLikes((prev) => (data.liked ? prev + 1 : prev - 1));
    } catch (error) {
      console.error("Error liking wallpaper:", error);
    }
  };

  const handleDownload = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      // Track the download
      await fetch(`/api/wallpapers/${id}/download`, {
        method: "POST",
      });
      
      // Fetch as blob and download
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${title.replace(/[^a-z0-9]/gi, '_')}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error("Error downloading wallpaper:", error);
    }
  };

  return (
    <div 
      onClick={handleCardClick}
      className="group relative overflow-hidden rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300 bg-gray-100 dark:bg-gray-800 cursor-pointer"
    >
      <div className="relative aspect-3/4">
          <Image
            src={imageUrl}
            alt={title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            priority={priority}
          />
        </div>

        {/* Under Review Badge - Shows on hover in top-left */}
        {status === "REVIEWING" && (
          <div id="reviewing" className="absolute top-3 left-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
            <div className="flex items-center gap-1.5 bg-blue-500/90 dark:bg-blue-600/90 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-lg">
              <ClockIcon className="w-4 h-4 text-white animate-pulse" />
              <span className="text-white text-sm font-medium">Under Review</span>
            </div>
          </div>
        )}

        {/* Pending Badge - Shows on hover in top-left */}
        {status === "PENDING" && (
          <div id="pending" className="absolute top-3 left-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
            <div className="flex items-center gap-1.5 bg-yellow-500/90 dark:bg-yellow-600/90 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-lg">
              <ClockIcon className="w-4 h-4 text-white" />
              <span className="text-white text-sm font-medium">Pending</span>
            </div>
          </div>
        )}

        <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/0 to-black/0 dark:from-black/80 dark:via-black/0 dark:to-black/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
            <h3 className="font-semibold text-lg mb-2 truncate">{title}</h3>
            <div className="flex items-start justify-between gap-2">
              <Link
                href={`/profile/${user.username}`}
                className="flex items-start gap-2 hover:underline min-w-0 shrink"
                onClick={(e) => e.stopPropagation()}
              >
                {user.avatar ? (
                  <Image
                    src={user.avatar}
                    alt={user.username}
                    width={24}
                    height={24}
                    className="rounded-full shrink-0"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-indigo-500 dark:bg-indigo-600 flex items-center justify-center text-xs shrink-0">
                    {user.username[0].toUpperCase()}
                  </div>
                )}
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-sm truncate">{user.name || user.username}</span>
                  {user.role && user.role !== "NORMAL" && (
                    <RoleBadge role={user.role} />
                  )}
                </div>
              </Link>
              <div className="text-xs text-gray-300 dark:text-gray-400 shrink-0">
                {width} × {height}
              </div>
            </div>

            <div className="flex items-center space-x-4 mt-3">
              <button
                onClick={handleLike}
                className="flex items-center space-x-1 hover:text-red-400 dark:hover:text-red-300 transition-colors"
              >
                {isLiked ? (
                  <HeartSolidIcon className="w-5 h-5 text-red-500 dark:text-red-400" />
                ) : (
                  <HeartIcon className="w-5 h-5" />
                )}
                <span className="text-sm">{likes}</span>
              </button>

              <div className="flex items-center space-x-1">
                <ChatBubbleLeftIcon className="w-5 h-5" />
                <span className="text-sm">{_count.comments}</span>
              </div>

              <button
                onClick={handleDownload}
                className="flex items-center space-x-1 hover:text-green-400 dark:hover:text-green-300 transition-colors"
              >
                <ArrowDownTrayIcon className="w-5 h-5" />
                <span className="text-sm">{_count.downloadRecords || 0}</span>
              </button>
            </div>
          </div>
        </div>
    </div>
  );
}
