import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  // Rate limit: 100 requests per minute per IP
  const identifier = getClientIp(request);
  const rateLimitResult = rateLimit(identifier, {
    maxRequests: 100,
    windowMs: 60 * 1000, // 1 minute
  });

  if (!rateLimitResult.success) {
    return NextResponse.json(
      { error: "Too many requests" },
      {
        status: 429,
        headers: {
          "Retry-After": rateLimitResult.resetTime.toString(),
          "X-RateLimit-Limit": "100",
          "X-RateLimit-Remaining": rateLimitResult.remaining.toString(),
          "X-RateLimit-Reset": rateLimitResult.resetTime.toString(),
        },
      },
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.toLowerCase() || "";

    // Fetch all wallpapers and extract tags
    const wallpapers = await prisma.wallpaper.findMany({
      select: {
        tags: true,
      },
    });

    // Collect all unique tags
    const tagsSet = new Set<string>();
    wallpapers.forEach((wallpaper: { tags: any }) => {
      try {
        const tags = JSON.parse(wallpaper.tags || "[]");
        tags.forEach((tag: string) => {
          if (tag) {
            tagsSet.add(tag.toLowerCase());
          }
        });
      } catch {
        // Skip invalid JSON
      }
    });

    // Convert to array and filter by query
    let tagsArray = Array.from(tagsSet);

    if (query) {
      tagsArray = tagsArray.filter((tag) => tag.includes(query));
    }

    // Sort by popularity (count occurrences)
    const tagCounts = new Map<string, number>();
    wallpapers.forEach((wallpaper: { tags: any }) => {
      try {
        const tags = JSON.parse(wallpaper.tags || "[]");
        tags.forEach((tag: string) => {
          const lowerTag = tag.toLowerCase();
          if (lowerTag) {
            tagCounts.set(lowerTag, (tagCounts.get(lowerTag) || 0) + 1);
          }
        });
      } catch {
        // Skip invalid JSON
      }
    });

    // Sort by count (most popular first) and limit to 20 results
    const sortedTags = tagsArray
      .map((tag) => ({
        tag,
        count: tagCounts.get(tag) || 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 20);

    return NextResponse.json({ tags: sortedTags });
  } catch (error) {
    console.error("Error fetching tags:", error);
    return NextResponse.json(
      { error: "Failed to fetch tags" },
      { status: 500 },
    );
  }
}
