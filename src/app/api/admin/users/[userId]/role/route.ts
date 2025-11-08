import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user is admin, developer, senior developer, or owner
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });

    const allowedRoles = ["OWNER", "SENIOR_DEVELOPER", "DEVELOPER", "ADMIN"];
    if (!currentUser || !allowedRoles.includes(currentUser.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { userId } = await params;
    const body = await request.json();
    const { role } = body;

    // Validate role
    const validRoles = [
      "OWNER",
      "ADMIN",
      "CERTIFIED_ARTIST",
      "ARTIST",
      "SENIOR_DEVELOPER",
      "DEVELOPER",
      "PLUS",
      "NORMAL",
    ];
    if (!validRoles.includes(role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }

    // Only OWNER can assign OWNER role or modify OWNER accounts
    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    if (targetUser?.role === "OWNER" && currentUser.role !== "OWNER") {
      return NextResponse.json(
        { error: "Cannot modify owner account" },
        { status: 403 },
      );
    }

    if (role === "OWNER" && currentUser.role !== "OWNER") {
      return NextResponse.json(
        { error: "Only owner can assign owner role" },
        { status: 403 },
      );
    }

    // Update user role
    await prisma.user.update({
      where: { id: userId },
      data: { role },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating user role:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
