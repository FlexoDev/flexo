import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import cloudinary from "@/lib/cloudinary";
import { verifyTurnstileToken } from "@/lib/turnstile";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { requireApiKey } from "@/lib/api-auth";
import sharp from "sharp";
import ExifReader from "exifreader";

// Image validation constants
const MIN_WIDTH = 1920;
const MIN_HEIGHT = 1080;
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB
const ALLOWED_ASPECT_RATIOS = [
  { ratio: 16 / 9, name: "16:9" },
  { ratio: 21 / 9, name: "21:9" },
  { ratio: 4 / 3, name: "4:3" },
  { ratio: 3 / 2, name: "3:2" },
  { ratio: 16 / 10, name: "16:10" },
  { ratio: 9 / 16, name: "9:16 (Mobile)" },
  { ratio: 1, name: "1:1 (Square)" },
];

// Calculate perceptual hash for duplicate detection
async function calculateImageHash(buffer: Buffer): Promise<string> {
  try {
    // Resize to 8x8 and convert to grayscale for phash
    const image = sharp(buffer);
    const { data } = await image
      .resize(8, 8, { fit: "fill" })
      .grayscale()
      .raw()
      .toBuffer({ resolveWithObject: true });

    // Calculate average
    const avg = data.reduce((sum, val) => sum + val, 0) / data.length;

    // Create hash based on pixels above/below average
    let hash = "";
    for (let i = 0; i < data.length; i++) {
      hash += data[i] > avg ? "1" : "0";
    }

    return hash;
  } catch (error) {
    console.error("Error calculating image hash:", error);
    return "";
  }
}

// Compare two hashes (Hamming distance)
function compareHashes(hash1: string, hash2: string): number {
  if (hash1.length !== hash2.length) return 100;
  let distance = 0;
  for (let i = 0; i < hash1.length; i++) {
    if (hash1[i] !== hash2[i]) distance++;
  }
  return (distance / hash1.length) * 100; // Return percentage difference
}

// Extract EXIF data
async function extractExifData(buffer: Buffer) {
  try {
    const tags = ExifReader.load(buffer);

    return {
      camera: tags.Model?.description || null,
      lens: tags.LensModel?.description || null,
      focalLength: tags.FocalLength?.description || null,
      aperture: tags.FNumber?.description
        ? `f/${tags.FNumber.description}`
        : null,
      shutterSpeed: tags.ExposureTime?.description || null,
      iso: tags.ISOSpeedRatings?.description || null,
      software: tags.Software?.description || null,
      dateTaken: tags.DateTimeOriginal?.description
        ? new Date(
            tags.DateTimeOriginal.description.replace(
              /^(\d{4}):(\d{2}):(\d{2})/,
              "$1-$2-$3",
            ),
          )
        : null,
    };
  } catch (error) {
    console.error("Error extracting EXIF:", error);
    return {
      camera: null,
      lens: null,
      focalLength: null,
      aperture: null,
      shutterSpeed: null,
      iso: null,
      software: null,
      dateTaken: null,
    };
  }
}

// GET all wallpapers with filters
export async function GET(request: NextRequest) {
  // Require WALLPAPER API key
  const apiKeyError = requireApiKey(request, "wallpaper");
  if (apiKeyError) return apiKeyError;

  // Rate limit: 100 requests per minute per IP (browsing should be fast)
  const ip = getClientIp(request);
  const rateLimitResult = rateLimit(ip, {
    maxRequests: 100,
    windowMs: 60 * 1000, // 1 minute
  });

  if (!rateLimitResult.success) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": Math.ceil(
            (rateLimitResult.resetTime - Date.now()) / 1000,
          ).toString(),
          "X-RateLimit-Limit": "100",
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": new Date(
            rateLimitResult.resetTime,
          ).toISOString(),
        },
      },
    );
  }

  try {
    const session = await auth();
    const searchParams = request.nextUrl.searchParams;
    const category = searchParams.get("category");
    const search = searchParams.get("search");
    const tag = searchParams.get("tag");
    const userId = searchParams.get("userId");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (category) {
      where.category = {
        equals: category,
        mode: "insensitive",
      };
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { tags: { contains: search, mode: "insensitive" } },
      ];
    }

    if (tag) {
      // Tags are stored as JSON array, so we need to search within the JSON string
      // This will match if the tag appears anywhere in the tags array
      where.tags = {
        contains: tag,
        mode: "insensitive",
      };
    }

    if (userId) {
      where.userId = userId;
    }

    const [wallpapers, total] = await Promise.all([
      prisma.wallpaper.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              username: true,
              name: true,
              avatar: true,
              role: true,
            },
          },
          reports: {
            select: {
              status: true,
            },
            where: {
              status: {
                in: ["PENDING", "REVIEWING"],
              },
            },
          },
          _count: {
            select: {
              likes: true,
              comments: true,
              downloadRecords: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        skip,
        take: limit,
      }),
      prisma.wallpaper.count({ where }),
    ]);

    // If user is logged in, check which wallpapers they've liked
    type WallpaperWithLike = (typeof wallpapers)[number] & {
      isLiked?: boolean;
    };
    let wallpapersWithLikeStatus: WallpaperWithLike[] = wallpapers;
    if (session?.user) {
      const likedWallpapers = await prisma.like.findMany({
        where: {
          userId: session.user.id,
          wallpaperId: {
            in: wallpapers.map((w: { id: string }) => w.id),
          },
        },
        select: {
          wallpaperId: true,
        },
      });

      const likedIds = new Set(
        likedWallpapers.map((l: { wallpaperId: string }) => l.wallpaperId),
      );
      wallpapersWithLikeStatus = wallpapers.map(
        (w: (typeof wallpapers)[0]) => ({
          ...w,
          isLiked: likedIds.has(w.id),
        }),
      );
    }

    // Add status from reports (show the most critical status)
    const wallpapersWithStatus = wallpapersWithLikeStatus.map(
      (w: (typeof wallpapersWithLikeStatus)[0]) => {
        const { reports, ...wallpaperData } = w;
        let status = null;

        if (reports && reports.length > 0) {
          // Prioritize REVIEWING over PENDING
          const hasReviewing = reports.some(
            (r: { status: string }) => r.status === "REVIEWING",
          );
          const hasPending = reports.some(
            (r: { status: string }) => r.status === "PENDING",
          );

          if (hasReviewing) {
            status = "REVIEWING";
          } else if (hasPending) {
            status = "PENDING";
          }
        }

        return {
          ...wallpaperData,
          status,
        };
      },
    );

    return NextResponse.json({
      wallpapers: wallpapersWithStatus,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching wallpapers:", error);
    return NextResponse.json(
      { error: "Failed to fetch wallpapers" },
      { status: 500 },
    );
  }
}

// POST - Upload new wallpaper - Requires authentication (no API key needed for logged-in users)
export async function POST(request: NextRequest) {
  // Rate limit: 5 requests per hour per IP (prevent spam uploads)
  const ip = getClientIp(request);
  const rateLimitResult = rateLimit(`upload:${ip}`, {
    maxRequests: 5,
    windowMs: 60 * 60 * 1000, // 1 hour
  });

  if (!rateLimitResult.success) {
    return NextResponse.json(
      { error: "Upload limit exceeded. Please try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": Math.ceil(
            (rateLimitResult.resetTime - Date.now()) / 1000,
          ).toString(),
          "X-RateLimit-Limit": "5",
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": new Date(
            rateLimitResult.resetTime,
          ).toISOString(),
        },
      },
    );
  }

  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;
    const title = formData.get("title") as string;
    const description = formData.get("description") as string;
    const category = formData.get("category") as string;
    const tagsString = formData.get("tags") as string;
    const turnstileToken = formData.get("turnstileToken") as string;

    // Verify Turnstile token
    if (turnstileToken) {
      const isValidToken = await verifyTurnstileToken(turnstileToken);
      if (!isValidToken) {
        return NextResponse.json(
          { error: "Failed security verification. Please try again." },
          { status: 400 },
        );
      }
    }

    if (!file || !title || !category) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          error: `File too large. Maximum size is ${MAX_FILE_SIZE / (1024 * 1024)}MB`,
        },
        { status: 400 },
      );
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Validate image dimensions and get metadata
    const metadata = await sharp(buffer).metadata();
    const { width = 0, height = 0 } = metadata;

    if (width < MIN_WIDTH || height < MIN_HEIGHT) {
      return NextResponse.json(
        {
          error: `Image resolution too low. Minimum required: ${MIN_WIDTH}x${MIN_HEIGHT}px. Your image: ${width}x${height}px`,
        },
        { status: 400 },
      );
    }

    // Validate aspect ratio
    const aspectRatio = width / height;
    const isValidRatio = ALLOWED_ASPECT_RATIOS.some(
      (allowed) => Math.abs(aspectRatio - allowed.ratio) < 0.1,
    );

    if (!isValidRatio) {
      const ratioNames = ALLOWED_ASPECT_RATIOS.map((r) => r.name).join(", ");
      return NextResponse.json(
        {
          error: `Invalid aspect ratio. Supported ratios: ${ratioNames}. Your image ratio: ${aspectRatio.toFixed(2)}`,
        },
        { status: 400 },
      );
    }

    // Extract EXIF data
    const exifData = await extractExifData(buffer);

    // Calculate image hash for duplicate detection
    const imageHash = await calculateImageHash(buffer);

    // Check for duplicates (allow up to 5% difference for minor edits)
    if (imageHash) {
      const existingWallpapers = await prisma.wallpaper.findMany({
        where: {
          imageHash: {
            not: null,
          },
        },
        select: {
          id: true,
          title: true,
          imageHash: true,
        },
      });

      for (const existing of existingWallpapers) {
        if (existing.imageHash) {
          const similarity = 100 - compareHashes(imageHash, existing.imageHash);
          if (similarity > 95) {
            return NextResponse.json(
              {
                error: `This image appears to be a duplicate or very similar to "${existing.title}". Please upload original content.`,
              },
              { status: 400 },
            );
          }
        }
      }
    }

    // Convert comma-separated tags to JSON array
    const tagsArray = tagsString
      ? tagsString
          .split(",")
          .map((tag) => tag.trim())
          .filter((tag) => tag.length > 0)
      : [];
    const tags = JSON.stringify(tagsArray);

    // Upload to Cloudinary
    const uploadResponse = await new Promise<{
      secure_url: string;
      public_id: string;
      width: number;
      height: number;
    }>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          {
            folder: "wallpapers",
            resource_type: "image",
          },
          (error, result) => {
            if (error) reject(error);
            else if (result) resolve(result);
            else reject(new Error("Upload failed"));
          },
        )
        .end(buffer);
    });

    // Create wallpaper record
    const wallpaper = await prisma.wallpaper.create({
      data: {
        title,
        description,
        category,
        tags,
        imageUrl: uploadResponse.secure_url,
        cloudinaryId: uploadResponse.public_id,
        width: uploadResponse.width,
        height: uploadResponse.height,
        userId: session.user.id,
        // Add EXIF data
        camera: exifData.camera,
        lens: exifData.lens,
        focalLength: exifData.focalLength,
        aperture: exifData.aperture,
        shutterSpeed: exifData.shutterSpeed,
        iso: exifData.iso,
        software: exifData.software,
        dateTaken: exifData.dateTaken,
        // Add image hash for duplicate detection
        imageHash,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            name: true,
            avatar: true,
            role: true,
          },
        },
      },
    });

    return NextResponse.json(wallpaper, { status: 201 });
  } catch (error) {
    console.error("Error uploading wallpaper:", error);
    return NextResponse.json(
      { error: "Failed to upload wallpaper" },
      { status: 500 },
    );
  }
}
