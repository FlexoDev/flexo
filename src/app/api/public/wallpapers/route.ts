import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api-client";

/**
 * Public proxy endpoint for browsing wallpapers
 * Adds master API key automatically for internal calls
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
    const url = `${baseUrl}/api/wallpapers?${searchParams.toString()}`;
    
    const response = await apiFetch(url);
    const data = await response.json();
    
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching wallpapers:", error);
    return NextResponse.json(
      { error: "Failed to fetch wallpapers" },
      { status: 500 }
    );
  }
}
