import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  generateVerificationToken,
  getVerificationExpiry,
  sendVerificationEmail,
} from "@/lib/email";

export async function POST(request: NextRequest) {
  try {
    const { email, username } = await request.json();

    if (!email || !username) {
      return NextResponse.json(
        { error: "Email and username are required" },
        { status: 400 },
      );
    }

    // Check if user already exists in database (and is already verified)
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser && existingUser.emailVerified) {
      return NextResponse.json(
        { error: "Email already verified" },
        { status: 400 },
      );
    }

    if (existingUser && !existingUser.emailVerified) {
      return NextResponse.json(
        {
          error:
            "User exists but not verified. This shouldn't happen in the new flow.",
        },
        { status: 400 },
      );
    }

    // Generate new verification token
    const verificationToken = generateVerificationToken();
    const verificationExpiry = getVerificationExpiry();

    // Send verification email
    await sendVerificationEmail(email, verificationToken, username);

    // Return new token data so client can update localStorage
    return NextResponse.json({
      message: "Verification email sent successfully",
      newToken: verificationToken,
      newExpiry: verificationExpiry.toISOString(),
    });
  } catch (error) {
    console.error("Resend verification error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
