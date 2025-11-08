import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// This endpoint should be called by a cron job (e.g., Vercel Cron)
// to periodically clean up expired unverified accounts
export async function POST(request: NextRequest) {
  try {
    // Verify the request is from a trusted source (cron job)
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Delete users who are not verified and whose token has expired
    const result = await prisma.user.deleteMany({
      where: {
        emailVerified: false,
        verificationExpiry: {
          lt: new Date(),
        },
      },
    });

    return NextResponse.json({
      message: "Cleanup completed",
      deletedCount: result.count,
    });
  } catch (error) {
    console.error("Cleanup error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
