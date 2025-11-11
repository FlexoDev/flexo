// app/not-found.tsx
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-gray-50 py-16 dark:bg-gray-950">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(34,197,94,0.25),transparent_55%)] dark:bg-[radial-gradient(circle_at_top,rgba(34,197,94,0.35),transparent_60%)]" />
      <div className="relative mx-auto flex max-w-4xl flex-col items-center gap-10 px-6 text-center">
        <div className="space-y-6">
          <p className="inline-flex items-center rounded-full border border-green-200 bg-white/70 px-4 py-1 text-sm font-semibold uppercase tracking-widest text-green-600 shadow-sm dark:border-green-900 dark:bg-green-900/30 dark:text-green-300">
            Lost in the gallery?
          </p>
          <h1 className="text-6xl font-black tracking-tight text-gray-900 dark:text-white sm:text-7xl">
            404
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300">
            The page you were looking for has slipped off our canvas. It might have been moved, renamed, or never existed.
          </p>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full bg-green-600 px-8 py-3 text-base font-semibold text-white shadow-lg shadow-green-600/30 transition hover:-translate-y-0.5 hover:bg-green-500"
          >
            Return home
          </Link>
          <Link
            href="/explore"
            className="inline-flex items-center justify-center rounded-full border border-gray-300 px-8 py-3 text-base font-semibold text-gray-700 transition hover:-translate-y-0.5 hover:border-green-500 hover:text-green-600 dark:border-gray-700 dark:text-gray-200 dark:hover:border-green-500 dark:hover:text-green-400"
          >
            Browse wallpapers
          </Link>
        </div>

        <div className="w-full rounded-2xl border border-gray-200/70 bg-white/70 p-6 text-left shadow-xl backdrop-blur dark:border-gray-800 dark:bg-gray-900/70">
          <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Maybe try…
          </p>
          <ul className="grid gap-3 text-gray-600 dark:text-gray-300 sm:grid-cols-2">
            <li className="rounded-xl bg-gray-50 px-4 py-3 text-sm dark:bg-gray-800/70">
              • Double-check the address for typos.
            </li>
            <li className="rounded-xl bg-gray-50 px-4 py-3 text-sm dark:bg-gray-800/70">
              • Use the search bar to find specific wallpapers.
            </li>
            <li className="rounded-xl bg-gray-50 px-4 py-3 text-sm dark:bg-gray-800/70">
              • Head back to the explore page for curated collections.
            </li>
            <li className="rounded-xl bg-gray-50 px-4 py-3 text-sm dark:bg-gray-800/70">
              • Contact support if you believe this is an error.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
