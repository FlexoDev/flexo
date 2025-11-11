import { NextRequest, NextResponse } from "next/server";

// API Key types and their corresponding environment variables
export type ApiKeyType = "admin" | "user" | "wallpaper" | "data" | "master";

const API_KEY_MAP: Record<ApiKeyType, string> = {
  admin: process.env.ADMIN_API_KEY || "",
  user: process.env.USER_API_KEY || "",
  wallpaper: process.env.WALLPAPER_API_KEY || "",
  data: process.env.DATA_API_KEY || "",
  master: process.env.API_MASTER_KEY || "",
};

/**
 * Check if the master key is being used
 * @param request - NextRequest object
 * @returns true if master key is valid
 */
function hasMasterKey(request: NextRequest): boolean {
  const apiKey = request.headers.get("x-api-key");
  const masterKey = process.env.API_MASTER_KEY;

  if (!apiKey || !masterKey) {
    return false;
  }

  return apiKey === masterKey;
}

/**
 * Verify API key from request headers (master key works for all)
 * @param request - NextRequest object
 * @param requiredKeyType - Type of API key required
 * @returns true if valid, false otherwise
 */
export function verifyApiKey(
  request: NextRequest,
  requiredKeyType: ApiKeyType,
): boolean {
  // Master key works for everything
  if (hasMasterKey(request)) {
    return true;
  }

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
 * Only checks API key - does NOT check session auth
 * @param request - NextRequest object
 * @param requiredKeyType - Type of API key required
 * @returns NextResponse if unauthorized, null if authorized
 */
export function requireApiKey(
  request: NextRequest,
  requiredKeyType: ApiKeyType,
): NextResponse | null {
  const isValid = verifyApiKey(request, requiredKeyType);

  if (!isValid) {
    return NextResponse.json(
      {
        error: "Unauthorized - Invalid or missing API key",
        message: `This endpoint requires a valid ${requiredKeyType.toUpperCase()} API key or MASTER API key in the x-api-key header`,
      },
      { status: 401 },
    );
  }

  return null;
}

/**
 * Check if request has valid API key OR is authenticated with session
 * Use this for endpoints that can be accessed either via API key or logged-in session
 * @param request - NextRequest object
 * @param requiredKeyType - Type of API key required (if not using session)
 * @returns true if has valid API key (session check must be done separately)
 */
export function hasApiKeyOrSession(
  request: NextRequest,
  requiredKeyType?: ApiKeyType,
): boolean {
  // Check for master key first
  if (hasMasterKey(request)) {
    return true;
  }

  // Check for specific API key if provided
  if (requiredKeyType) {
    return verifyApiKey(request, requiredKeyType);
  }

  // Check if ANY valid API key is present
  const apiKey = request.headers.get("x-api-key");
  if (!apiKey) {
    return false;
  }

  return Object.values(API_KEY_MAP).some((key) => key && apiKey === key);
}

/**
 * Check if request has any valid API key (for endpoints that accept multiple key types)
 * @param request - NextRequest object
 * @param allowedKeyTypes - Array of allowed API key types
 * @returns true if any valid key is present
 */
export function verifyAnyApiKey(
  request: NextRequest,
  allowedKeyTypes: ApiKeyType[],
): boolean {
  // Master key works for everything
  if (hasMasterKey(request)) {
    return true;
  }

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
  allowedKeyTypes: ApiKeyType[],
): NextResponse | null {
  const isValid = verifyAnyApiKey(request, allowedKeyTypes);

  if (!isValid) {
    return NextResponse.json(
      {
        error: "Unauthorized - Invalid or missing API key",
        message: `This endpoint requires one of the following API keys: ${allowedKeyTypes.join(", ").toUpperCase()} or MASTER API key`,
      },
      { status: 401 },
    );
  }

  return null;
}
