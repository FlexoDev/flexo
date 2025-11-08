import Link from "next/link";
import { prisma } from "@/lib/prisma";

const categories = [
  { name: "Nature", slug: "nature", emoji: "🌿" },
  { name: "Abstract", slug: "abstract", emoji: "🎨" },
  { name: "Animals", slug: "animals", emoji: "🦁" },
  { name: "Space", slug: "space", emoji: "🚀" },
  { name: "Architecture", slug: "architecture", emoji: "🏛️" },
  { name: "Technology", slug: "technology", emoji: "💻" },
  { name: "Art", slug: "art", emoji: "🖼️" },
  { name: "Minimalist", slug: "minimalist", emoji: "⚪" },
];

export default async function CategoriesPage() {
  // Get count for each category
  const categoryCounts = await Promise.all(
    categories.map(async (category) => {
      const count = await prisma.wallpaper.count({
        where: {
          category: category.name,
        },
      });
      return { ...category, count };
    }),
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-100 mb-4">
            Browse by Category
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300">
            Discover wallpapers organized by themes and styles
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {categoryCounts.map((category) => (
            <Link
              key={category.slug}
              href={`/categories/${category.slug}`}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-md hover:shadow-xl dark:shadow-gray-900/50 dark:hover:shadow-gray-900/70 transition-shadow p-8 text-center group"
            >
              <div className="text-6xl mb-4 group-hover:scale-110 transition-transform">
                {category.emoji}
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
                {category.name}
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                {category.count}{" "}
                {category.count === 1 ? "wallpaper" : "wallpapers"}
              </p>
            </Link>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link
            href="/explore"
            className="inline-block bg-green-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors"
          >
            Explore All Wallpapers
          </Link>
        </div>
      </div>
    </div>
  );
}
