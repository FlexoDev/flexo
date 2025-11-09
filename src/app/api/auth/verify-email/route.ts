import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code");
    const email = searchParams.get("email");

    if (!code || !email) {
      return NextResponse.json(
        { error: "Code and email are required" },
        { status: 400 },
      );
    }

    return NextResponse.json({
      message:
        "Code and email validated. Send user data to complete verification.",
    });
  } catch (error) {
    console.error("Email verification error:", error);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, email, userData } = body;

    if (!code || !email || !userData) {
      return NextResponse.json(
        { error: "Code, email, and user data are required" },
        { status: 400 },
      );
    }

    // Validate the verification code matches
    if (userData.verificationToken !== code) {
      return NextResponse.json(
        { error: "Invalid verification code" },
        { status: 400 },
      );
    }

    // Check if token is expired
    const expiryDate = new Date(userData.verificationExpiry);
    if (expiryDate < new Date()) {
      return NextResponse.json(
        { error: "Verification code expired. Please register again." },
        { status: 400 },
      );
    }

    // Check if user already exists in database
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email: userData.email }, { username: userData.username }],
      },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "User with this email or username already exists" },
        { status: 400 },
      );
    }

    // Create the verified user in database
    const user = await prisma.user.create({
      data: {
        email: userData.email,
        username: userData.username,
        password: userData.password,
        name: userData.name || null,
        role: "NORMAL",
        emailVerified: true,
        verificationToken: null,
        verificationExpiry: null,
      },
    });

    return NextResponse.json({
      message: "Email verified successfully! Account created.",
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        name: user.name,
      },
    });
  } catch (error) {
    console.error("Email verification error:", error);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
