import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireApiKey } from "@/lib/api-auth";

// GET all reports (admin only)
export async function GET(request: NextRequest) {
  // Require ADMIN API key (or master key)
  const apiKeyError = requireApiKey(request, "admin");
  if (apiKeyError) return apiKeyError;

  try {
    // If API key is valid, check for session OR just allow API key access
    const session = await auth();
    
    // If there's a session, verify the role
    if (session?.user) {
      const allowedRoles = ["OWNER", "ADMIN", "SENIOR_DEVELOPER", "DEVELOPER"];
      if (!allowedRoles.includes(session.user.role || "")) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }
    // If no session, API key alone is sufficient (for external access)

    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get("status");

    const where: Record<string, unknown> = {};
    if (status) {
      where.status = status;
    }

    const reports = await prisma.report.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            name: true,
            avatar: true,
          },
        },
        wallpaper: {
          select: {
            id: true,
            title: true,
            imageUrl: true,
            user: {
              select: {
                id: true,
                username: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({ reports });
  } catch (error) {
    console.error("Error fetching reports:", error);
    return NextResponse.json(
      { error: "Failed to fetch reports" },
      { status: 500 }
    );
  }
}

// PATCH - Update report status
export async function PATCH(request: NextRequest) {
  // Require ADMIN API key (or master key)
  const apiKeyError = requireApiKey(request, "admin");
  if (apiKeyError) return apiKeyError;

  try {
    // If API key is valid, check for session OR just allow API key access
    const session = await auth();
    
    // If there's a session, verify the role
    if (session?.user) {
      const allowedRoles = ["OWNER", "ADMIN", "SENIOR_DEVELOPER", "DEVELOPER"];
      if (!allowedRoles.includes(session.user.role || "")) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }
    // If no session, API key alone is sufficient (for external access)

    const body = await request.json();
    const { reportId, status, adminNotes } = body;

    if (!reportId || !status) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const validStatuses = ["PENDING", "REVIEWING", "RESOLVED", "DISMISSED"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const report = await prisma.report.update({
      where: { id: reportId },
      data: {
        status,
        adminNotes: adminNotes || undefined,
        resolvedAt: ["RESOLVED", "DISMISSED"].includes(status)
          ? new Date()
          : null,
        resolvedBy: ["RESOLVED", "DISMISSED"].includes(status)
          ? session?.user?.id || null
          : null,
      },
      include: {
        wallpaper: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    return NextResponse.json({ report });
  } catch (error) {
    console.error("Error updating report:", error);
    return NextResponse.json(
      { error: "Failed to update report" },
      { status: 500 }
    );
  }
}
