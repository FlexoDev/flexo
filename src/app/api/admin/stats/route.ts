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

    // Get statistics
    const [totalUsers, totalWallpapers, totalDownloads, totalLikes] =
      await Promise.all([
        prisma.user.count(),
        prisma.wallpaper.count(),
        prisma.download.count(),
        prisma.like.count(),
      ]);

    return NextResponse.json({
      totalUsers,
      totalWallpapers,
      totalDownloads,
      totalLikes,
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
