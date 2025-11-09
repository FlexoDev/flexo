import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { verifyTurnstileToken } from "@/lib/turnstile";
import {
  generateVerificationToken,
  getVerificationExpiry,
  sendVerificationEmail,
} from "@/lib/email";

const registerSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(20),
  password: z.string().min(6),
  name: z.string().optional(),
  turnstileToken: z.string(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log("Registration request body:", body);
    const { email, username, password, name, turnstileToken } =
      registerSchema.parse(body);

    // Verify Turnstile token
    const isValidToken = await verifyTurnstileToken(turnstileToken);
    if (!isValidToken) {
      return NextResponse.json(
        { error: "Failed security verification. Please try again." },
        { status: 400 },
      );
    }

    // Check if user already exists in database
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }],
      },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "User with this email or username already exists" },
        { status: 400 },
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Check if email verification is enabled
    const emailVerificationEnabled =
      process.env.EMAIL_VERIFICATION_ENABLED === "true";

    if (emailVerificationEnabled) {
      // Email verification flow: store in localStorage
      const verificationToken = generateVerificationToken();
      const verificationExpiry = getVerificationExpiry();

      // Send verification email (but don't create user yet - will be stored in localStorage)
      await sendVerificationEmail(email, verificationToken, username);

      return NextResponse.json(
        {
          message:
            "Registration successful! Please check your email to verify your account.",
          requiresVerification: true,
          pendingUser: {
            email,
            username,
            password: hashedPassword,
            plainPassword: password, // Store plain password for auto-login after verification
            name,
            verificationToken,
            verificationExpiry: verificationExpiry.toISOString(),
          },
        },
        { status: 201 },
      );
    } else {
      // No email verification: create user immediately
      const user = await prisma.user.create({
        data: {
          email,
          username,
          password: hashedPassword,
          name,
          role: "NORMAL",
          emailVerified: true, // Auto-verified when verification is disabled
        },
      });

      return NextResponse.json(
        {
          message: "Registration successful!",
          requiresVerification: false,
          user: {
            id: user.id,
            email: user.email,
            username: user.username,
            name: user.name,
          },
        },
        { status: 201 },
      );
    }
  } catch (error) {
    console.error("Registration error:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.issues },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
