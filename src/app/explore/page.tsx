"use client";

import { useState, useEffect } from "react";
import WallpaperCard from "@/components/WallpaperCard";
import WallpaperSkeleton from "@/components/WallpaperSkeleton";
import { FunnelIcon } from "@heroicons/react/24/outline";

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
  status?: string | null;
}

const gridOptions = [
  { value: 2, label: "2 columns", class: "grid-cols-1 sm:grid-cols-2" },
  {
    value: 3,
    label: "3 columns",
    class: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  },
  {
    value: 4,
    label: "4 columns",
    class: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
  },
  {
    value: 5,
    label: "5 columns",
    class: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
  },
];

const categories = [
  "All",
  "Nature",
  "Abstract",
  "Animals",
  "Space",
  "Architecture",
  "Technology",
  "Art",
  "Minimalist",
];

export default function ExplorePage() {
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [loading, setLoading] = useState(true);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [gridSize, setGridSize] = useState(4);
  const [showGridMenu, setShowGridMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery.trim());
    }, 500); // 500ms delay

    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const fetchWallpapers = () => {
      setIsTransitioning(true);
      const params = new URLSearchParams();

      if (selectedCategory !== "All") {
        params.append("category", selectedCategory);
      }

      if (debouncedSearchQuery) {
        params.append("search", debouncedSearchQuery);
      }

      fetch(`/api/wallpapers?${params.toString()}`, {
        headers: {
          "x-api-key": process.env.NEXT_PUBLIC_API_MASTER_KEY || "",
        },
      })
        .then((res) => res.json())
        .then((data) => {
          // Small delay to show transition
          setTimeout(() => {
            setWallpapers(data.wallpapers);
            setLoading(false);
            setIsTransitioning(false);
          }, 150);
        })
        .catch((err) => {
          console.error("Error fetching wallpapers:", err);
          setLoading(false);
          setIsTransitioning(false);
        });
    };

    fetchWallpapers();
  }, [selectedCategory, debouncedSearchQuery]);

  const currentGrid = gridOptions.find((opt) => opt.value === gridSize);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
            <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-100">
              Explore Wallpapers
            </h1>
          </div>

          {/* Skeleton Grid */}
          <div className={`grid ${currentGrid?.class} gap-6`}>
            {Array.from({ length: 8 }).map((_, i) => (
              <WallpaperSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-100">
            Explore Wallpapers
          </h1>

          {/* Grid Size Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowGridMenu(!showGridMenu)}
              className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-900 dark:text-gray-100"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
              <span className="text-sm font-medium">
                {gridSize === 2
                  ? "Large Grid"
                  : gridSize === 3
                    ? "Medium Grid"
                    : "Small Grid"}
              </span>
            </button>

            {showGridMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-10">
                <button
                  onClick={() => {
                    setGridSize(2);
                    setShowGridMenu(false);
                  }}
                  className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                    gridSize === 2
                      ? "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400"
                      : "text-gray-900 dark:text-gray-100"
                  } rounded-t-lg`}
                >
                  Large Grid (2 columns)
                </button>
                <button
                  onClick={() => {
                    setGridSize(3);
                    setShowGridMenu(false);
                  }}
                  className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                    gridSize === 3
                      ? "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400"
                      : "text-gray-900 dark:text-gray-100"
                  }`}
                >
                  Medium Grid (3 columns)
                </button>
                <button
                  onClick={() => {
                    setGridSize(4);
                    setShowGridMenu(false);
                  }}
                  className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                    gridSize === 4
                      ? "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400"
                      : "text-gray-900 dark:text-gray-100"
                  } rounded-b-lg`}
                >
                  Small Grid (4 columns)
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <input
            type="text"
            placeholder="Search wallpapers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-400"
          />
        </div>

        {/* Category Filter */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <FunnelIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              Categories
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 transform hover:scale-105 ${
                  selectedCategory === category
                    ? "bg-green-600 text-white shadow-lg shadow-green-500/50"
                    : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {wallpapers.length > 0 ? (
          <div
            className={`grid ${currentGrid?.class} gap-6 transition-opacity duration-300 ${
              isTransitioning ? "opacity-0" : "opacity-100"
            }`}
          >
            {wallpapers.map((wallpaper, index) => (
              <WallpaperCard
                key={wallpaper.id}
                {...wallpaper}
                priority={index < 8} // Prioritize first row for LCP
              />
            ))}
          </div>
        ) : (
          <div
            className={`text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow transition-opacity duration-300 ${
              isTransitioning ? "opacity-0" : "opacity-100"
            }`}
          >
            <p className="text-gray-500 dark:text-gray-400 text-lg">
              No wallpapers found
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
