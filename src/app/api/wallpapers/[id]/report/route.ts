import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const { reason, description } = body;

    // Validate reason
    const validReasons = [
      "INAPPROPRIATE",
      "SPAM",
      "COPYRIGHT",
      "LOW_QUALITY",
      "OFFENSIVE",
      "OTHER",
    ];

    if (!reason || !validReasons.includes(reason)) {
      return NextResponse.json(
        { error: "Invalid report reason" },
        { status: 400 },
      );
    }

    // Check if wallpaper exists
    const wallpaper = await prisma.wallpaper.findUnique({
      where: { id },
    });

    if (!wallpaper) {
      return NextResponse.json(
        { error: "Wallpaper not found" },
        { status: 404 },
      );
    }

    // Check if user already reported this wallpaper
    const existingReport = await prisma.report.findFirst({
      where: {
        userId: session.user.id,
        wallpaperId: id,
        status: {
          in: ["PENDING", "REVIEWING"],
        },
      },
    });

    if (existingReport) {
      return NextResponse.json(
        { error: "You have already reported this wallpaper" },
        { status: 400 },
      );
    }

    // Create report
    const report = await prisma.report.create({
      data: {
        reason,
        description,
        userId: session.user.id,
        wallpaperId: id,
        status: "PENDING",
      },
    });

    return NextResponse.json(
      { message: "Report submitted successfully", report },
      { status: 201 },
    );
  } catch (error) {
    console.error("Error creating report:", error);
    return NextResponse.json(
      { error: "Failed to submit report" },
      { status: 500 },
    );
  }
}
