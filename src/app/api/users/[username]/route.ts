import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { requireApiKey } from "@/lib/api-auth";

type Params = Promise<{ username: string }>;

// GET user profile
export async function GET(
  request: NextRequest,
  { params }: { params: Params },
) {
  // Require USER API key
  const apiKeyError = requireApiKey(request, "user");
  if (apiKeyError) return apiKeyError;

  // Rate limit: 60 requests per minute per IP
  const ip = getClientIp(request);
  const rateLimitResult = rateLimit(ip, {
    maxRequests: 60,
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
          "X-RateLimit-Limit": "60",
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": new Date(
            rateLimitResult.resetTime,
          ).toISOString(),
        },
      },
    );
  }

  try {
    const { username } = await params;

    const user = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        name: true,
        bio: true,
        avatar: true,
        role: true,
        createdAt: true,
        _count: {
          select: {
            wallpapers: true,
            followers: true,
            following: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Fetch wallpapers
    const wallpapers = await prisma.wallpaper.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            name: true,
            avatar: true,
            role: true,
          },
        },
        reports: {
          select: {
            status: true,
          },
          where: {
            status: {
              in: ["PENDING", "REVIEWING"],
            },
          },
        },
        _count: {
          select: {
            likes: true,
            comments: true,
            downloadRecords: true,
          },
        },
      },
    });

    // Add status from reports
    const wallpapersWithStatus = wallpapers.map((w: typeof wallpapers[0]) => {
      const { reports, ...wallpaperData } = w;
      let status = null;

      if (reports && reports.length > 0) {
        const hasReviewing = reports.some((r: { status: string }) => r.status === "REVIEWING");
        const hasPending = reports.some((r: { status: string }) => r.status === "PENDING");

        if (hasReviewing) {
          status = "REVIEWING";
        } else if (hasPending) {
          status = "PENDING";
        }
      }

      return {
        ...wallpaperData,
        status,
      };
    });

    return NextResponse.json({ user, wallpapers: wallpapersWithStatus });
  } catch (error) {
    console.error("Error fetching user:", error);
    return NextResponse.json(
      { error: "Failed to fetch user" },
      { status: 500 },
    );
  }
}

// PATCH - Update user profile
export async function PATCH(
  request: NextRequest,
  { params }: { params: Params },
) {
  // Require USER API key
  const apiKeyError = requireApiKey(request, "user");
  if (apiKeyError) return apiKeyError;

  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { username } = await params;

    const user = await prisma.user.findUnique({
      where: { username },
    });

    if (!user || user.id !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();

    const updated = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        name: body.name,
        bio: body.bio,
        avatar: body.avatar,
      },
      select: {
        id: true,
        username: true,
        name: true,
        bio: true,
        avatar: true,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error updating user:", error);
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 },
    );
  }
}
