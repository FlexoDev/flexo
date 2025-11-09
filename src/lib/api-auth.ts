import { NextRequest, NextResponse } from "next/server";

// API Key types and their corresponding environment variables
export type ApiKeyType = "admin" | "user" | "wallpaper" | "data";

const API_KEY_MAP: Record<ApiKeyType, string> = {
  admin: process.env.ADMIN_API_KEY || "",
  user: process.env.USER_API_KEY || "",
  wallpaper: process.env.WALLPAPER_API_KEY || "",
  data: process.env.DATA_API_KEY || "",
};

/**
 * Verify API key from request headers
 * @param request - NextRequest object
 * @param requiredKeyType - Type of API key required
 * @returns true if valid, false otherwise
 */
export function verifyApiKey(
  request: NextRequest,
  requiredKeyType: ApiKeyType
): boolean {
  const apiKey = request.headers.get("x-api-key");
  
  if (!apiKey) {
    return false;
  }

  const validKey = API_KEY_MAP[requiredKeyType];
  
  if (!validKey) {
    console.error(`API key not configured for type: ${requiredKeyType}`);
    return false;
  }

  return apiKey === validKey;
}

/**
 * Middleware to protect API routes with API key authentication
 * @param request - NextRequest object
 * @param requiredKeyType - Type of API key required
 * @returns NextResponse if unauthorized, null if authorized
 */
export function requireApiKey(
  request: NextRequest,
  requiredKeyType: ApiKeyType
): NextResponse | null {
  const isValid = verifyApiKey(request, requiredKeyType);

  if (!isValid) {
    return NextResponse.json(
      { 
        error: "Unauthorized - Invalid or missing API key",
        message: `This endpoint requires a valid ${requiredKeyType.toUpperCase()} API key in the x-api-key header`
      },
      { status: 401 }
    );
  }

  return null;
}

/**
 * Check if request has any valid API key (for endpoints that accept multiple key types)
 * @param request - NextRequest object
 * @param allowedKeyTypes - Array of allowed API key types
 * @returns true if any valid key is present
 */
export function verifyAnyApiKey(
  request: NextRequest,
  allowedKeyTypes: ApiKeyType[]
): boolean {
  return allowedKeyTypes.some((keyType) => verifyApiKey(request, keyType));
}

/**
 * Middleware for endpoints that accept multiple API key types
 * @param request - NextRequest object
 * @param allowedKeyTypes - Array of allowed API key types
 * @returns NextResponse if unauthorized, null if authorized
 */
export function requireAnyApiKey(
  request: NextRequest,
  allowedKeyTypes: ApiKeyType[]
): NextResponse | null {
  const isValid = verifyAnyApiKey(request, allowedKeyTypes);

  if (!isValid) {
    return NextResponse.json(
      { 
        error: "Unauthorized - Invalid or missing API key",
        message: `This endpoint requires one of the following API keys: ${allowedKeyTypes.join(", ").toUpperCase()}`
      },
      { status: 401 }
    );
  }

  return null;
}
