import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireApiKey } from "@/lib/api-auth";

export async function GET(request: NextRequest) {
  // Require ADMIN API key (or master key)
  const apiKeyError = requireApiKey(request, "admin");
  if (apiKeyError) return apiKeyError;

  try {
    // If API key is valid, check for session OR just allow API key access
    const session = await auth();
    
    // If there's a session, verify the role
    if (session?.user) {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { role: true },
      });

      const allowedRoles = ["OWNER", "SENIOR_DEVELOPER", "DEVELOPER", "ADMIN"];
      if (!user || !allowedRoles.includes(user.role)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }
    // If no session, API key alone is sufficient (for external access)

    // Get all wallpapers
    const wallpapers = await prisma.wallpaper.findMany({
      select: {
        id: true,
        title: true,
        imageUrl: true,
        category: true,
        views: true,
        downloads: true,
        createdAt: true,
        user: {
          select: {
            username: true,
          },
        },
        _count: {
          select: {
            likes: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 50,
    });

    return NextResponse.json({ wallpapers });
  } catch (error) {
    console.error("Error fetching wallpapers:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
