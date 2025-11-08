import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token");

    if (!token) {
      return NextResponse.redirect(
        new URL("/login?error=invalid-token", request.url),
      );
    }

    // Find user with this token
    const user = await prisma.user.findUnique({
      where: { verificationToken: token },
    });

    if (!user) {
      return NextResponse.redirect(
        new URL("/login?error=invalid-token", request.url),
      );
    }

    // Check if token is expired
    if (user.verificationExpiry && user.verificationExpiry < new Date()) {
      // Delete expired unverified account
      await prisma.user.delete({
        where: { id: user.id },
      });
      return NextResponse.redirect(
        new URL("/register?error=token-expired", request.url),
      );
    }

    // Verify the user
    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        verificationToken: null,
        verificationExpiry: null,
      },
    });

    return NextResponse.redirect(
      new URL("/login?success=email-verified", request.url),
    );
  } catch (error) {
    console.error("Email verification error:", error);
    return NextResponse.redirect(
      new URL("/login?error=verification-failed", request.url),
    );
  }
}
