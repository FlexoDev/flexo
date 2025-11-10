import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api-client";

/**
 * Public proxy endpoint for stats
 * Adds master API key automatically for internal calls
 */
export async function GET() {
  try {
    const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
    const response = await apiFetch(`${baseUrl}/api/stats`);
    const data = await response.json();
    
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch stats" },
      { status: 500 }
    );
  }
}
