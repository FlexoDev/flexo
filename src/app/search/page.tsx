"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import WallpaperCard from "@/components/WallpaperCard";
import WallpaperSkeleton from "@/components/WallpaperSkeleton";
import {
  MagnifyingGlassIcon,
  HashtagIcon,
  FunnelIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";

interface Wallpaper {
  id: string;
  title: string;
  imageUrl: string;
  width: number;
  height: number;
  user: {
    id: string;
    username: string;
    name: string | null;
    avatar: string | null;
  };
  _count: {
    likes: number;
    comments: number;
    downloadRecords: number;
  };
}

interface Tag {
  tag: string;
  count: number;
}

function SearchPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [tags, setTags] = useState<Tag[]>([]);
  const [popularTags, setPopularTags] = useState<Tag[]>([]);
  const [showTagDropdown, setShowTagDropdown] = useState(false);
  const [tagQuery, setTagQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("recent");
  const dropdownRef = useRef<HTMLFormElement>(null);
  const tagParam = searchParams.get("tag");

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

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setShowTagDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch popular tags on mount
  useEffect(() => {
    fetchPopularTags();
  }, []);

  useEffect(() => {
    const q = searchParams.get("q");
    const tag = searchParams.get("tag");

    if (tag) {
      // Clear query when viewing a tag search
      setQuery("");
      performTagSearch(tag);
    } else if (q) {
      setQuery(q);
      performSearch(q);
    } else {
      // Reset state when no search params
      setQuery("");
      setSearched(false);
      setWallpapers([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const performSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) return;

    setLoading(true);
    setSearched(true);
    try {
      let url = `/api/wallpapers?search=${encodeURIComponent(searchQuery)}`;
      if (category !== "all") {
        url += `&category=${encodeURIComponent(category)}`;
      }
      const res = await fetch(url, {
        headers: {
          "x-api-key": process.env.NEXT_PUBLIC_API_MASTER_KEY || "",
        },
      });
      const data = await res.json();
      let results = data.wallpapers || [];

      // Apply sorting
      results = sortWallpapers(results, sortBy);
      setWallpapers(results);
    } catch (error) {
      console.error("Search error:", error);
      setWallpapers([]);
    } finally {
      setLoading(false);
    }
  };

  const performTagSearch = async (tag: string) => {
    setLoading(true);
    setSearched(true);
    try {
      let url = `/api/wallpapers?tag=${encodeURIComponent(tag)}`;
      if (category !== "all") {
        url += `&category=${encodeURIComponent(category)}`;
      }
      const res = await fetch(url, {
        headers: {
          "x-api-key": process.env.NEXT_PUBLIC_API_MASTER_KEY || "",
        },
      });
      const data = await res.json();
      let results = data.wallpapers || [];

      // Apply sorting
      results = sortWallpapers(results, sortBy);
      setWallpapers(results);
    } catch (error) {
      console.error("Tag search error:", error);
      setWallpapers([]);
    } finally {
      setLoading(false);
    }
  };

  const sortWallpapers = (results: Wallpaper[], sort: string) => {
    switch (sort) {
      case "popular":
        return [...results].sort((a, b) => b._count.likes - a._count.likes);
      case "downloads":
        return [...results].sort(
          (a, b) => b._count.downloadRecords - a._count.downloadRecords,
        );
      case "recent":
      default:
        return results;
    }
  };

  const fetchTags = async (searchQuery: string) => {
    try {
      const res = await fetch(
        `/api/tags?q=${encodeURIComponent(searchQuery)}`,
        {
          headers: {
            "x-api-key": process.env.NEXT_PUBLIC_API_MASTER_KEY || "",
          },
        },
      );
      const data = await res.json();
      setTags(data.tags || []);
    } catch (error) {
      console.error("Error fetching tags:", error);
      setTags([]);
    }
  };

  const fetchPopularTags = async () => {
    try {
      const res = await fetch("/api/tags?limit=12", {
        headers: { "x-api-key": process.env.NEXT_PUBLIC_API_MASTER_KEY || "" },
      });
      const data = await res.json();
      setPopularTags(data.tags || []);
    } catch (error) {
      console.error("Error fetching popular tags:", error);
      setPopularTags([]);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);

    // Check if user typed '#'
    const hashIndex = value.lastIndexOf("#");
    if (hashIndex !== -1) {
      const afterHash = value.substring(hashIndex + 1);
      setTagQuery(afterHash);
      setShowTagDropdown(true);
      fetchTags(afterHash);
    } else {
      setShowTagDropdown(false);
      setTagQuery("");
    }
  };

  const selectTag = (tag: string) => {
    // Replace the #query with the selected tag
    const hashIndex = query.lastIndexOf("#");
    const beforeHash = query.substring(0, hashIndex);
    setQuery(beforeHash + "#" + tag);
    setShowTagDropdown(false);
    setTagQuery("");
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();

    // If search is empty, redirect to /search with no params
    if (!query.trim()) {
      router.push("/search");
      setSearched(false);
      setWallpapers([]);
      return;
    }

    // Check if searching by tag
    if (query.trim().startsWith("#")) {
      const tag = query.trim().substring(1);
      router.push(`/search?tag=${encodeURIComponent(tag)}`);
    } else {
      router.push(`/search?q=${encodeURIComponent(query)}`);
    }
  };

  // Re-apply filters when category or sort changes
  useEffect(() => {
    if (searched && wallpapers.length > 0) {
      const q = searchParams.get("q");
      const tag = searchParams.get("tag");
      if (tag) {
        performTagSearch(tag);
      } else if (q) {
        performSearch(q);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, sortBy]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto mb-12">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-100 mb-8 text-center">
            {tagParam
              ? `Wallpapers tagged with #${tagParam}`
              : "Search Wallpapers"}
          </h1>

          {tagParam && (
            <div className="flex justify-center mb-6">
              <Button
                onClick={() => router.push("/search")}
                variant="outline"
                className="gap-2 dark:border-gray-700"
              >
                <XMarkIcon className="w-4 h-4" />
                Clear tag and search again
              </Button>
            </div>
          )}

          {!tagParam && (
            <form
              onSubmit={handleSearch}
              className="relative space-y-2"
              ref={dropdownRef}
            >
              <div className="relative flex gap-2">
                <div className="relative flex-1">
                  <Input
                    type="text"
                    value={query}
                    onChange={handleInputChange}
                    placeholder="Search by title, description, or #tags..."
                    className="h-14 text-lg px-6 pr-12 dark:text-white dark:placeholder-gray-400 dark:border-gray-700 dark:focus:border-green-500 dark:focus:border-2 dark:focus-visible:ring-transparent"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        router.push("/search");
                        setSearched(false);
                        setWallpapers([]);
                      }}
                      className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
                      aria-label="Clear search"
                    >
                      {query.includes("#") ? (
                        <HashtagIcon className="w-5 h-5 text-green-600 dark:text-green-400" />
                      ) : (
                        <XMarkIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                      )}
                    </button>
                  )}
                </div>
                <Button
                  type="submit"
                  size="lg"
                  className="h-14 px-8 bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-600"
                >
                  {loading ? (
                    <>
                      <Spinner className="w-6 h-6 mr-2" />
                      Searching...
                    </>
                  ) : (
                    <>
                      <MagnifyingGlassIcon className="w-6 h-6 mr-2" />
                      Search
                    </>
                  )}
                </Button>
              </div>

              {/* Tip text */}
              <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
                💡 Tip: Use{" "}
                <span className="font-mono bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded">
                  #tags
                </span>{" "}
                to search by tags
              </p>

              {/* Tag Autocomplete using Command */}
              {showTagDropdown && tags.length > 0 && (
                <Command className="absolute z-50 w-full mt-2 rounded-xl border-2 border-green-500 dark:border-green-600 shadow-2xl bg-white dark:bg-gray-800 overflow-hidden animate-slide-down">
                  <CommandList className="max-h-80">
                    <CommandEmpty className="py-6 text-center text-gray-500">
                      {tagQuery ? (
                        <span>
                          No tags found for <span className="text-gray-900 dark:text-gray-100">#{tagQuery}</span>
                        </span>
                      ) : (
                        "No tags found."
                      )}
                    </CommandEmpty>
                    <CommandGroup
                      heading="Available Tags"
                      className="px-2 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider"
                    >
                      {tags.map((tag) => (
                        <CommandItem
                          key={tag.tag}
                          onSelect={() => selectTag(tag.tag)}
                          className="flex items-center justify-between cursor-pointer px-4 py-3 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/20 aria-selected:bg-green-100 dark:aria-selected:bg-green-900/30 transition-colors"
                        >
                          <span className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900/40 flex items-center justify-center">
                              <HashtagIcon className="w-4 h-4 text-green-600 dark:text-green-400" />
                            </div>
                            <span className="font-medium text-gray-900 dark:text-gray-100">
                              {tag.tag}
                            </span>
                          </span>
                          <Badge
                            variant="secondary"
                            className="ml-3 bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 border-0"
                          >
                            {tag.count}{" "}
                            {tag.count === 1 ? "wallpaper" : "wallpapers"}
                          </Badge>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              )}
            </form>
          )}

          {/* Filters - Show after search or when browsing tags */}
          {(searched || tagParam) && !loading && (
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 items-start sm:items-center justify-between mt-6 p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex items-center gap-2">
                <FunnelIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Filters
                </span>
                {(category !== "all" || sortBy !== "recent") && (
                  <button
                    onClick={() => {
                      setCategory("all");
                      setSortBy("recent");
                    }}
                    className="ml-2 text-xs text-green-600 dark:text-green-400 hover:underline"
                  >
                    Clear all
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-3 w-full sm:w-auto">
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="w-full sm:w-[180px] dark:border-gray-700">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem
                        key={cat.toLowerCase()}
                        value={cat.toLowerCase()}
                      >
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-full sm:w-[180px] dark:border-gray-700">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="recent">Most Recent</SelectItem>
                    <SelectItem value="popular">Most Popular</SelectItem>
                    <SelectItem value="downloads">Most Downloaded</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </div>

        {loading && (
          <div>
            <div className="mb-6">
              <div className="flex items-center gap-2">
                <Spinner className="w-5 h-5 text-green-600 dark:text-green-400" />
                <p className="text-gray-600 dark:text-gray-400 text-lg">
                  Searching...
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <WallpaperSkeleton key={i} />
              ))}
            </div>
          </div>
        )}

        {!loading && searched && (
          <div>
            <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
              <div>
                <p className="text-gray-600 dark:text-gray-400 text-lg">
                  {wallpapers.length > 0 ? (
                    <span className="flex items-center gap-2">
                      Found{" "}
                      <Badge className="bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 text-base px-3 py-1">
                        {wallpapers.length}
                      </Badge>{" "}
                      {wallpapers.length === 1 ? "result" : "results"}
                      {tagParam
                        ? ` for tag #${tagParam}`
                        : ` for "${searchParams.get("q")}"`}
                    </span>
                  ) : tagParam ? (
                    `No wallpapers found with tag #${tagParam}`
                  ) : (
                    `No results found for "${searchParams.get("q")}"`
                  )}
                </p>
              </div>
            </div>

            {wallpapers.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {wallpapers.map((wallpaper) => (
                  <WallpaperCard key={wallpaper.id} {...wallpaper} />
                ))}
              </div>
            ) : (
              <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700">
                <div className="max-w-md mx-auto px-6">
                  <MagnifyingGlassIcon className="w-20 h-20 mx-auto text-gray-300 dark:text-gray-600 mb-6" />
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-3">
                    No wallpapers found
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-6">
                    {tagParam
                      ? `We couldn't find any wallpapers tagged with #${tagParam}. Try a different tag!`
                      : "Try adjusting your search or browse all wallpapers."}
                  </p>
                  <Button
                    onClick={() => router.push("/explore")}
                    className="bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-600"
                  >
                    Browse All Wallpapers
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {!searched && !loading && (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700">
            <MagnifyingGlassIcon className="w-16 h-16 mx-auto text-gray-400 dark:text-gray-500 mb-4" />
            <p className="text-gray-500 dark:text-gray-400 text-lg mb-2">
              Enter a search term to find wallpapers
            </p>
            <p className="text-gray-400 dark:text-gray-500 text-sm mb-8">
              💡 Tip: Use #tags to search by tags
            </p>

            {/* Popular Tags */}
            {popularTags.length > 0 && (
              <div className="max-w-2xl mx-auto mt-8">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                  Popular Tags
                </h3>
                <div className="flex flex-wrap gap-2 justify-center">
                  {popularTags.map((tag) => (
                    <button
                      key={tag.tag}
                      onClick={() =>
                        router.push(
                          `/search?tag=${encodeURIComponent(tag.tag)}`,
                        )
                      }
                      className="group inline-flex items-center gap-2 px-4 py-2 bg-green-50 dark:bg-green-900/20 hover:bg-green-100 dark:hover:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full transition-colors border border-green-200 dark:border-green-800"
                    >
                      <HashtagIcon className="w-4 h-4" />
                      <span className="font-medium">{tag.tag}</span>
                      <Badge
                        variant="secondary"
                        className="bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 border-0 text-xs"
                      >
                        {tag.count}
                      </Badge>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background p-8">
          <Spinner />
        </div>
      }
    >
      <SearchPageContent />
    </Suspense>
  );
}
