"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import { signIn } from "next-auth/react";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email");

  const [code, setCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();

    if (code.length !== 6) {
      toast.error("Please enter a valid 6-digit code");
      return;
    }

    // Get pending user data from localStorage
    const pendingUserJson = localStorage.getItem("pendingUser");
    if (!pendingUserJson) {
      toast.error("Registration data not found. Please register again.");
      setTimeout(() => router.push("/register"), 1500);
      return;
    }

    let pendingUser;
    try {
      pendingUser = JSON.parse(pendingUserJson);
    } catch {
      toast.error("Invalid registration data. Please register again.");
      localStorage.removeItem("pendingUser");
      setTimeout(() => router.push("/register"), 1500);
      return;
    }

    setIsLoading(true);

    try {
      // Send POST request with user data
      const response = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          email,
          userData: pendingUser,
        }),
      });

      if (response.ok) {
        // Clear localStorage after successful verification
        localStorage.removeItem("pendingUser");
        toast.success(
          "Email verified successfully! Account created. Logging you in...",
        );

        // Auto-login the user with plain password
        const signInResult = await signIn("credentials", {
          email: pendingUser.email,
          password: pendingUser.plainPassword, // Use the plain password stored in localStorage
          redirect: false,
        });

        if (signInResult?.ok) {
          setTimeout(() => router.push("/explore"), 1500);
        } else {
          // If auto-login fails, redirect to login page
          setTimeout(() => router.push("/login"), 1500);
        }
      } else {
        const data = await response.json();
        toast.error(data.error || "Verification failed");
      }
    } catch {
      toast.error("An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      toast.error("Email not provided");
      return;
    }

    // Get pending user data from localStorage
    const pendingUserJson = localStorage.getItem("pendingUser");
    if (!pendingUserJson) {
      toast.error("Registration data not found. Please register again.");
      setTimeout(() => router.push("/register"), 1500);
      return;
    }

    let pendingUser;
    try {
      pendingUser = JSON.parse(pendingUserJson);
    } catch {
      toast.error("Invalid registration data. Please register again.");
      localStorage.removeItem("pendingUser");
      setTimeout(() => router.push("/register"), 1500);
      return;
    }

    setIsResending(true);

    try {
      const response = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          username: pendingUser.username,
        }),
      });

      if (response.ok) {
        const data = await response.json();

        // Update localStorage with new token and expiry
        pendingUser.verificationToken = data.newToken;
        pendingUser.verificationExpiry = data.newExpiry;
        localStorage.setItem("pendingUser", JSON.stringify(pendingUser));

        toast.success("Verification code sent! Check your email.");
      } else {
        const data = await response.json();
        toast.error(data.error || "Failed to resend code");
      }
    } catch {
      toast.error("An error occurred. Please try again.");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-gray-50 dark:bg-gray-900">
      <div className="w-full max-w-md space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Verify Your Email</h1>
          <p className="text-gray-600 dark:text-gray-400">
            We sent a 6-digit code to <strong className="text-gray-900 dark:text-gray-100">{email}</strong>
          </p>
        </div>

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <Input
              type="text"
              placeholder="Enter 6-digit code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              maxLength={6}
              className="text-center text-2xl tracking-widest dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100"
              required
            />
          </div>

          <Button type="submit" className="w-full bg-green-600 dark:bg-green-700 hover:bg-green-700 dark:hover:bg-green-600" disabled={isLoading}>
            {isLoading && <Spinner className="mr-2 size-4" />}
            {isLoading ? "Verifying..." : "Verify Email"}
          </Button>
        </form>

        <div className="text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Didn&apos;t receive the code?{" "}
            <button
              onClick={handleResend}
              disabled={isResending}
              className="font-medium text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300 underline disabled:opacity-50 inline-flex items-center gap-1"
            >
              {isResending && <Spinner className="size-3" />}
              {isResending ? "Sending..." : "Resend"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Spinner className="size-8" />
      </div>
    }>
      <VerifyEmailContent />
    </Suspense>
  );
}
