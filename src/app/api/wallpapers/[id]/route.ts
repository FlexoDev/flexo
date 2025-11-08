import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import cloudinary from "@/lib/cloudinary";

type Params = Promise<{ id: string }>;

// GET single wallpaper
export async function GET(
  request: NextRequest,
  { params }: { params: Params },
) {
  try {
    const { id } = await params;

    const wallpaper = await prisma.wallpaper.findUnique({
      where: { id },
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
        comments: {
          where: {
            parentId: null, // Only get top-level comments
          },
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
            replies: {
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
              },
              orderBy: {
                createdAt: "asc",
              },
            },
          },
          orderBy: {
            createdAt: "desc",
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

    if (!wallpaper) {
      return NextResponse.json(
        { error: "Wallpaper not found" },
        { status: 404 },
      );
    }

    // Increment views
    await prisma.wallpaper.update({
      where: { id },
      data: { views: { increment: 1 } },
    });

    // Add status from reports
    const { reports, ...wallpaperData } = wallpaper;
    let status = null;

    if (reports && reports.length > 0) {
      const hasReviewing = reports.some(
        (r: { status: string }) => r.status === "REVIEWING",
      );
      const hasPending = reports.some(
        (r: { status: string }) => r.status === "PENDING",
      );

      if (hasReviewing) {
        status = "REVIEWING";
      } else if (hasPending) {
        status = "PENDING";
      }
    }

    return NextResponse.json({
      ...wallpaperData,
      status,
    });
  } catch (error) {
    console.error("Error fetching wallpaper:", error);
    return NextResponse.json(
      { error: "Failed to fetch wallpaper" },
      { status: 500 },
    );
  }
}

// DELETE wallpaper
export async function DELETE(
  request: NextRequest,
  { params }: { params: Params },
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const wallpaper = await prisma.wallpaper.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
          },
        },
      },
    });

    if (!wallpaper) {
      return NextResponse.json(
        { error: "Wallpaper not found" },
        { status: 404 },
      );
    }

    // Get current user's role
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });

    // Allow deletion if user is the owner OR if user is admin/owner role
    const isOwner = wallpaper.userId === session.user.id;
    const isAdmin =
      currentUser &&
      ["OWNER", "ADMIN", "SENIOR_DEVELOPER", "DEVELOPER"].includes(
        currentUser.role,
      );

    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Delete from Cloudinary
    await cloudinary.uploader.destroy(wallpaper.cloudinaryId);

    // Delete from database (reports will be cascade deleted)
    await prisma.wallpaper.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Wallpaper deleted successfully" });
  } catch (error) {
    console.error("Error deleting wallpaper:", error);
    return NextResponse.json(
      { error: "Failed to delete wallpaper" },
      { status: 500 },
    );
  }
}

// PATCH - Update wallpaper
export async function PATCH(
  request: NextRequest,
  { params }: { params: Params },
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();

    const wallpaper = await prisma.wallpaper.findUnique({
      where: { id },
    });

    if (!wallpaper) {
      return NextResponse.json(
        { error: "Wallpaper not found" },
        { status: 404 },
      );
    }

    if (wallpaper.userId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updated = await prisma.wallpaper.update({
      where: { id },
      data: {
        title: body.title,
        description: body.description,
        category: body.category,
        tags: body.tags,
      },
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
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error updating wallpaper:", error);
    return NextResponse.json(
      { error: "Failed to update wallpaper" },
      { status: 500 },
    );
  }
}
