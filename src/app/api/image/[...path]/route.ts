import { NextRequest, NextResponse } from "next/server"

export async function GET(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  try {
    // Reconstruct the Cloudinary URL from the path segments
    const cloudinaryUrl = `https://res.cloudinary.com/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/${params.path.join("/")}`
    
    // Fetch the image from Cloudinary
    const response = await fetch(cloudinaryUrl, {
      // Cache the response
      next: { revalidate: 3600 }, // Cache for 1 hour
    })

    if (!response.ok) {
      return NextResponse.json(
        { error: "Image not found" },
        { status: 404 }
      )
    }

    // Get the image blob
    const blob = await response.blob()
    const contentType = response.headers.get("content-type") || "image/jpeg"

    // Return the image with proper headers
    return new NextResponse(blob, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600, immutable",
        // Prevent embedding on other domains (optional security)
        "X-Content-Type-Options": "nosniff",
      },
    })
  } catch (error) {
    console.error("Error proxying image:", error)
    return NextResponse.json(
      { error: "Failed to load image" },
      { status: 500 }
    )
  }
}
