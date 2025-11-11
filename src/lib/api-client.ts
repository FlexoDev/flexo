/**
 * API Client Helper
 * Automatically adds the master API key to requests from server components/actions
 */

/**
 * Get headers with API key for internal API calls
 * Use this for server-side API calls that need the master key
 */
export function getApiHeaders(): HeadersInit {
  return {
    "x-api-key": process.env.API_MASTER_KEY || "",
    "Content-Type": "application/json",
  };
}

/**
 * Fetch helper that automatically includes the master API key
 * Use this for server-side API calls within the app
 *
 * @example
 * const wallpapers = await apiFetch('/api/wallpapers');
 */
export async function apiFetch(
  url: string,
  options?: RequestInit,
): Promise<Response> {
  return fetch(url, {
    ...options,
    headers: {
      ...getApiHeaders(),
      ...options?.headers,
    },
  });
}

/**
 * Type-safe API fetch with JSON response
 *
 * @example
 * const data = await apiJson<{ wallpapers: Wallpaper[] }>('/api/wallpapers');
 */
export async function apiJson<T>(
  url: string,
  options?: RequestInit,
): Promise<T> {
  const response = await apiFetch(url, options);

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Request failed" }));
    throw new Error(error.error || `API request failed: ${response.status}`);
  }

  return response.json();
}
