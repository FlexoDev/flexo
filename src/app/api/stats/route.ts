import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { requireApiKey } from "@/lib/api-auth";

// Public stats endpoint
export async function GET(request: NextRequest) {
  // Require DATA API key
  const apiKeyError = requireApiKey(request, "data");
  if (apiKeyError) return apiKeyError;

  // Rate limit: 100 requests per minute per IP
  const ip = getClientIp(request);
  const rateLimitResult = rateLimit(ip, {
    maxRequests: 100,
    windowMs: 60 * 1000, // 1 minute
  });

  if (!rateLimitResult.success) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": Math.ceil(
            (rateLimitResult.resetTime - Date.now()) / 1000,
          ).toString(),
          "X-RateLimit-Limit": "100",
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": new Date(
            rateLimitResult.resetTime,
          ).toISOString(),
        },
      },
    );
  }

  try {
    // Get basic public statistics
    const [totalUsers, totalWallpapers] = await Promise.all([
      prisma.user.count(),
      prisma.wallpaper.count(),
    ]);

    return NextResponse.json({
      totalUsers,
      totalWallpapers,
    });
  } catch (error) {
    console.error("Error fetching public stats:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
