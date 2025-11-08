import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user is admin, developer, senior developer, or owner
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });

    const allowedRoles = ["OWNER", "SENIOR_DEVELOPER", "DEVELOPER", "ADMIN"];
    if (!user || !allowedRoles.includes(user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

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
