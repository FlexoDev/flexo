import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const ADMIN_API_KEY = process.env.ADMIN_API_KEY;

function validateAdminReportsKey(request: NextRequest) {
  if (!ADMIN_API_KEY) {
    console.error("ADMIN_API_KEY is not configured");
    return NextResponse.json(
      { error: "Server configuration error" },
      { status: 500 }
    );
  }

  const providedKey =
    request.headers.get("x-admin-api-key") ||
    request.headers.get("x-api-key") ||
    request.nextUrl.searchParams.get("api_key");

  if (!providedKey || providedKey !== ADMIN_API_KEY) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return null;
}

// GET all reports (admin only)
export async function GET(request: NextRequest) {
  try {
    const apiKeyValidation = validateAdminReportsKey(request);
    if (apiKeyValidation) {
      return apiKeyValidation;
    }

    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user is admin or owner
    const allowedRoles = ["OWNER", "ADMIN", "SENIOR_DEVELOPER", "DEVELOPER"];
    if (!allowedRoles.includes(session.user.role || "")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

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
  try {
    const apiKeyValidation = validateAdminReportsKey(request);
    if (apiKeyValidation) {
      return apiKeyValidation;
    }

    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user is admin or owner
    const allowedRoles = ["OWNER", "ADMIN", "SENIOR_DEVELOPER", "DEVELOPER"];
    if (!allowedRoles.includes(session.user.role || "")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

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
          ? session.user.id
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
