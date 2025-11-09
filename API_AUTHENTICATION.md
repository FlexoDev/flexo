# API Authentication Guide

## Overview

All API endpoints in FLEXO are protected with API key authentication. You must include a valid API key in the request headers to access any API endpoint.

## API Key Types

FLEXO uses four types of API keys, each controlling access to different parts of the application:

### 1. **ADMIN_API_KEY**
- **Purpose**: Access to admin-related endpoints
- **Endpoints Protected**:
  - `/api/admin/users` - Manage users
  - `/api/admin/stats` - Admin statistics
  - `/api/admin/reports` - View/manage reports
  - `/api/admin/wallpapers` - Admin wallpaper management

### 2. **USER_API_KEY**
- **Purpose**: Access to user-related endpoints
- **Endpoints Protected**:
  - `/api/users/[username]` - Get/update user profiles
  - `/api/users/[username]/follow` - Follow/unfollow users
  - `/api/users/[username]/follow-status` - Check follow status
  - `/api/users/me` - Get current user info

### 3. **WALLPAPER_API_KEY**
- **Purpose**: Access to wallpaper-related endpoints
- **Endpoints Protected**:
  - `/api/wallpapers` - Get/upload wallpapers
  - `/api/wallpapers/[id]` - Get/update/delete specific wallpaper
  - `/api/wallpapers/[id]/like` - Like/unlike wallpapers
  - `/api/wallpapers/[id]/comments` - Wallpaper comments
  - `/api/wallpapers/[id]/download` - Download wallpaper
  - `/api/wallpapers/[id]/report` - Report wallpaper

### 4. **DATA_API_KEY**
- **Purpose**: Access to general data endpoints
- **Endpoints Protected**:
  - `/api/stats` - Public statistics
  - `/api/tags` - Browse tags

## How to Use

### Setting API Keys

Add your API keys to the `.env` file:

```env
ADMIN_API_KEY=your_secure_admin_key_here
USER_API_KEY=your_secure_user_key_here
WALLPAPER_API_KEY=your_secure_wallpaper_key_here
DATA_API_KEY=your_secure_data_key_here
```

### Making API Requests

Include the appropriate API key in the `x-api-key` header:

#### Example: Fetch Wallpapers

```bash
curl -X GET https://flexo.com/api/wallpapers \
  -H "x-api-key: your_wallpaper_api_key_here"
```

#### Example: Get User Profile

```bash
curl -X GET https://flexo.com/api/users/username123 \
  -H "x-api-key: your_user_api_key_here"
```

#### Example: Admin Stats

```bash
curl -X GET https://flexo.com/api/admin/stats \
  -H "x-api-key: your_admin_api_key_here"
```

### JavaScript/TypeScript Example

```typescript
const response = await fetch('/api/wallpapers', {
  headers: {
    'x-api-key': process.env.WALLPAPER_API_KEY || '',
    'Content-Type': 'application/json'
  }
});

const data = await response.json();
```

### Next.js Client Component Example

```typescript
'use client';

async function fetchWallpapers() {
  const response = await fetch('/api/wallpapers', {
    headers: {
      'x-api-key': process.env.NEXT_PUBLIC_WALLPAPER_API_KEY || ''
    }
  });
  
  if (!response.ok) {
    console.error('API request failed:', await response.json());
    return;
  }
  
  return response.json();
}
```

## Error Responses

### 401 Unauthorized - Missing or Invalid API Key

```json
{
  "error": "Unauthorized - Invalid or missing API key",
  "message": "This endpoint requires a valid WALLPAPER API key in the x-api-key header"
}
```

### Response Headers

```
Status: 401 Unauthorized
Content-Type: application/json
```

## Security Best Practices

1. **Never commit API keys to version control**
   - Use `.env` files (already in `.gitignore`)
   - Use environment variables in production

2. **Use different keys for different environments**
   - Development keys for local testing
   - Production keys for live deployment

3. **Rotate keys regularly**
   - Change API keys periodically
   - Immediately rotate if a key is compromised

4. **Keep keys secure**
   - Don't share API keys in public channels
   - Store keys in secure secret management systems

5. **Use HTTPS only**
   - Never send API keys over unencrypted HTTP

## For Frontend Integration

Since these are backend API keys, you'll need to:

1. **Option A**: Make API calls from server components/API routes
   ```typescript
   // app/wallpapers/page.tsx (Server Component)
   export default async function WallpapersPage() {
     const res = await fetch('http://localhost:3000/api/wallpapers', {
       headers: {
         'x-api-key': process.env.WALLPAPER_API_KEY || ''
       }
     });
     const data = await res.json();
     return <div>{/* render wallpapers */}</div>;
   }
   ```

2. **Option B**: Create internal API routes that add the key
   ```typescript
   // app/api/internal/wallpapers/route.ts
   export async function GET() {
     const response = await fetch('http://localhost:3000/api/wallpapers', {
       headers: {
         'x-api-key': process.env.WALLPAPER_API_KEY || ''
       }
     });
     return response;
   }
   ```

## Troubleshooting

### "Invalid or missing API key" error
- Verify the API key is correctly set in `.env`
- Check you're using the correct key type for the endpoint
- Ensure the header name is exactly `x-api-key` (lowercase)

### API key not found in environment
- Restart your development server after adding/changing `.env`
- Verify the key name matches exactly (case-sensitive)

## Implementation Details

The API key authentication is implemented in `/src/lib/api-auth.ts` and uses the following functions:

- `requireApiKey(request, keyType)` - Validate single API key type
- `requireAnyApiKey(request, allowedTypes)` - Validate multiple key types
- `verifyApiKey(request, keyType)` - Check if key is valid (boolean)
- `verifyAnyApiKey(request, allowedTypes)` - Check any of multiple keys

These are imported and used at the beginning of API route handlers before any other logic.
