import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireApiKey } from "@/lib/api-auth";

export async function GET(request: NextRequest) {
  // Require ADMIN API key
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

    // Get all users
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        name: true,
        role: true,
        avatar: true,
        createdAt: true,
        _count: {
          select: {
            wallpapers: true,
            followers: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({ users });
  } catch (error) {
    console.error("Error fetching users:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
