import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import WallpaperCard from "@/components/WallpaperCard";
import Link from "next/link";

type Params = Promise<{ category: string }>;

const categories = [
  "nature",
  "abstract",
  "animals",
  "space",
  "architecture",
  "technology",
  "art",
  "minimalist",
];

export default async function CategoryPage({ params }: { params: Params }) {
  const { category } = await params;
  const categoryLower = category.toLowerCase();

  if (!categories.includes(categoryLower)) {
    notFound();
  }

  const categoryTitle =
    category.charAt(0).toUpperCase() + category.slice(1).toLowerCase();

  const wallpapers = await prisma.wallpaper.findMany({
    where: {
      category: categoryTitle,
    },
    orderBy: {
      createdAt: "desc",
    },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          name: true,
          avatar: true,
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
  });

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <Link
            href="/categories"
            className="text-green-600 hover:text-green-700 font-medium mb-4 inline-block"
          >
            ← Back to Categories
          </Link>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            {categoryTitle} Wallpapers
          </h1>
          <p className="text-gray-600">
            Explore {wallpapers.length} {categoryTitle.toLowerCase()} wallpapers
          </p>
        </div>

        {wallpapers.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {wallpapers.map((wallpaper: (typeof wallpapers)[0]) => (
              <WallpaperCard key={wallpaper.id} {...wallpaper} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <p className="text-gray-500 text-lg mb-4">
              No {categoryTitle.toLowerCase()} wallpapers found yet
            </p>
            <Link
              href="/upload"
              className="bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700 inline-block"
            >
              Upload First {categoryTitle} Wallpaper
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
