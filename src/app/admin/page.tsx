"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  UserGroupIcon,
  PhotoIcon,
  ChartBarIcon,
  ShieldCheckIcon,
  HeartIcon,
  FlagIcon,
  ClockIcon,
  EllipsisVerticalIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";

interface Stats {
  totalUsers: number;
  totalWallpapers: number;
  totalDownloads: number;
  totalLikes: number;
}

interface User {
  id: string;
  username: string;
  email: string;
  name: string | null;
  role: string;
  avatar: string | null;
  createdAt: string;
  _count: {
    wallpapers: number;
    followers: number;
  };
}

interface Wallpaper {
  id: string;
  title: string;
  imageUrl: string;
  category: string;
  views: number;
  downloads: number;
  createdAt: string;
  user: {
    username: string;
  };
  _count: {
    likes: number;
  };
}

interface Report {
  id: string;
  reason: string;
  description: string | null;
  status: string;
  createdAt: string;
  resolvedAt: string | null;
  adminNotes: string | null;
  user: {
    id: string;
    username: string;
    name: string | null;
    avatar: string | null;
  };
  wallpaper: {
    id: string;
    title: string;
    imageUrl: string;
    user: {
      id: string;
      username: string;
      name: string | null;
    };
  };
}

const roleColors: Record<string, string> = {
  OWNER: "bg-purple-600 text-white dark:bg-purple-800 dark:text-purple-100",
  SENIOR_DEVELOPER:
    "bg-teal-600 text-white dark:bg-teal-800 dark:text-teal-100",
  DEVELOPER: "bg-cyan-600 text-white dark:bg-cyan-800 dark:text-cyan-100",
  ADMIN: "bg-red-600 text-white dark:bg-red-800 dark:text-red-100",
  CERTIFIED_ARTIST:
    "bg-blue-600 text-white dark:bg-blue-800 dark:text-blue-100",
  ARTIST: "bg-green-600 text-white dark:bg-green-800 dark:text-green-100",
  PLUS: "bg-yellow-600 text-black dark:bg-yellow-700 dark:text-yellow-100",
  NORMAL: "bg-gray-600 text-white dark:bg-gray-800 dark:text-gray-200",
};

export default function AdminPanel() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    "stats" | "users" | "wallpapers" | "reports"
  >("stats");
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<string | null>(null);

  // Delete wallpaper dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [wallpaperToDelete, setWallpaperToDelete] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const checkAccess = async () => {
      if (status === "loading") return;

      if (!session) {
        router.push("/login");
        return;
      }

      try {
        // Fetch current user's role
        const userRes = await fetch("/api/users/me");
        const userData = await userRes.json();
        setUserRole(userData.role);

        // Allow OWNER, ADMIN, SENIOR_DEVELOPER, and DEVELOPER
        const allowedRoles = [
          "OWNER",
          "SENIOR_DEVELOPER",
          "DEVELOPER",
          "ADMIN",
        ];
        if (!allowedRoles.includes(userData.role)) {
          router.push("/");
          return;
        }

        // Load admin data
        await loadStats();
        await loadUsers();
        await loadWallpapers();
        await loadReports();
      } catch (error) {
        console.error("Error checking access:", error);
        router.push("/");
      } finally {
        setLoading(false);
      }
    };

    checkAccess();
  }, [session, status, router]);

  const loadStats = async () => {
    try {
      const res = await fetch("/api/admin/stats", {
        headers: {
          "x-api-key": "flexo_master_key_2025_all_access_secure_random_string",
        },
      });
      const data = await res.json();
      setStats(data);
    } catch (error) {
      console.error("Error loading stats:", error);
    }
  };

  const loadUsers = async () => {
    try {
      const res = await fetch("/api/admin/users", {
        headers: {
          "x-api-key": "flexo_master_key_2025_all_access_secure_random_string",
        },
      });
      const data = await res.json();
      setUsers(data.users);
    } catch (error) {
      console.error("Error loading users:", error);
    }
  };

  const loadWallpapers = async () => {
    try {
      const res = await fetch("/api/admin/wallpapers", {
        headers: {
          "x-api-key": "flexo_master_key_2025_all_access_secure_random_string",
        },
      });
      const data = await res.json();
      setWallpapers(data.wallpapers);
    } catch (error) {
      console.error("Error loading wallpapers:", error);
    }
  };

  const loadReports = async () => {
    try {
      const res = await fetch("/api/admin/reports", {
        headers: {
          "x-api-key": "flexo_master_key_2025_all_access_secure_random_string",
        },
      });
      const data = await res.json();
      setReports(data.reports);
    } catch (error) {
      console.error("Error loading reports:", error);
    }
  };

  const updateReportStatus = async (
    reportId: string,
    status: string,
    adminNotes?: string,
  ) => {
    try {
      await fetch("/api/admin/reports", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": "flexo_master_key_2025_all_access_secure_random_string",
        },
        body: JSON.stringify({ reportId, status, adminNotes }),
      });
      await loadReports();
    } catch (error) {
      console.error("Error updating report:", error);
    }
  };

  const updateUserRole = async (userId: string, newRole: string) => {
    try {
      await fetch(`/api/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": "flexo_master_key_2025_all_access_secure_random_string",
        },
        body: JSON.stringify({ role: newRole }),
      });
      await loadUsers();
    } catch (error) {
      console.error("Error updating role:", error);
    }
  };

  const deleteWallpaper = async (wallpaperId: string) => {
    if (!confirm("Are you sure you want to delete this wallpaper?")) return;

    try {
      await fetch(`/api/wallpapers/${wallpaperId}`, {
        method: "DELETE",
      });
      await loadWallpapers();
    } catch (error) {
      console.error("Error deleting wallpaper:", error);
    }
  };

  const deleteReportedWallpaper = async (
    wallpaperId: string,
    wallpaperTitle: string,
  ) => {
    setWallpaperToDelete({ id: wallpaperId, title: wallpaperTitle });
    setDeleteDialogOpen(true);
  };

  const confirmDeleteWallpaper = async () => {
    if (!wallpaperToDelete) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/wallpapers/${wallpaperToDelete.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminNote: deleteReason || "Deleted by admin due to report",
        }),
      });

      if (res.ok) {
        // After successful deletion, the report will be auto-deleted due to CASCADE
        await loadReports();
        setDeleteDialogOpen(false);
        setWallpaperToDelete(null);
        setDeleteReason("");
      } else {
        const data = await res.json();
        alert(data.error || "Failed to delete wallpaper");
      }
    } catch (error) {
      console.error("Error deleting wallpaper:", error);
      alert("Failed to delete wallpaper");
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading || status === "loading") {
    return (
      <div className="relative min-h-screen overflow-hidden bg-linear-to-b from-slate-100 via-white to-slate-200 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.15),transparent)] dark:bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.25),transparent)]" />
        <div className="relative flex min-h-screen items-center justify-center px-6 py-16">
          <div className="w-full max-w-md rounded-3xl border border-slate-200/70 bg-white/80 p-10 text-center shadow-[0_25px_70px_rgba(148,163,184,0.35)] backdrop-blur-xl dark:border-white/10 dark:bg-white/5 dark:shadow-[0_25px_70px_rgba(15,23,42,0.55)]">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-400/10 dark:border-emerald-400/50 dark:bg-emerald-400/10">
              <Spinner className="h-8 w-8 text-emerald-500 dark:text-emerald-300" />
            </div>

            <p className="text-lg font-semibold tracking-wide text-slate-900 dark:text-white">
              Preparing your admin tools
            </p>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Pulling metrics, user records, and moderation queues. Hang tight!
            </p>

            <div className="mt-8 h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
              <span className="block h-full animate-[pulse_1.2s_ease-in-out_infinite] bg-emerald-500/80 dark:bg-emerald-400/80" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Allow OWNER, ADMIN, SENIOR_DEVELOPER, and DEVELOPER
  const allowedRoles = ["OWNER", "SENIOR_DEVELOPER", "DEVELOPER", "ADMIN"];
  if (!userRole || !allowedRoles.includes(userRole)) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-2">
            <ShieldCheckIcon className="w-10 h-10 text-green-600 dark:text-green-400" />
            <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-100">
              Admin Panel
            </h1>
          </div>
          <p className="text-gray-600 dark:text-gray-400">
            Manage users, wallpapers, and view statistics
          </p>
        </div>

        {/* Tabs */}
        <div className="mb-8 border-b border-gray-200 dark:border-gray-700">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab("stats")}
              className={`${
                activeTab === "stats"
                  ? "border-green-500 text-green-600 dark:text-green-400"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600"
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2`}
            >
              <ChartBarIcon className="w-5 h-5" />
              <span>Statistics</span>
            </button>
            <button
              onClick={() => setActiveTab("users")}
              className={`${
                activeTab === "users"
                  ? "border-green-500 text-green-600 dark:text-green-400"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600"
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2`}
            >
              <UserGroupIcon className="w-5 h-5" />
              <span>Users ({users?.length || 0})</span>
            </button>
            <button
              onClick={() => setActiveTab("wallpapers")}
              className={`${
                activeTab === "wallpapers"
                  ? "border-green-500 text-green-600 dark:text-green-400"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600"
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2`}
            >
              <PhotoIcon className="w-5 h-5" />
              <span>Wallpapers ({wallpapers?.length || 0})</span>
            </button>
            <button
              onClick={() => setActiveTab("reports")}
              className={`${
                activeTab === "reports"
                  ? "border-green-500 text-green-600 dark:text-green-400"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600"
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2`}
            >
              <FlagIcon className="w-5 h-5" />
              <span>Reports ({reports?.length || 0})</span>
            </button>
          </nav>
        </div>

        {/* Statistics Tab */}
        {activeTab === "stats" && stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    Total Users
                  </p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                    {stats.totalUsers}
                  </p>
                </div>
                <UserGroupIcon className="w-12 h-12 text-green-600 dark:text-green-400" />
              </div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    Total Wallpapers
                  </p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                    {stats.totalWallpapers}
                  </p>
                </div>
                <PhotoIcon className="w-12 h-12 text-green-600 dark:text-green-400" />
              </div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    Total Downloads
                  </p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                    {stats.totalDownloads}
                  </p>
                </div>
                <ChartBarIcon className="w-12 h-12 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    Total Likes
                  </p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                    {stats.totalLikes}
                  </p>
                </div>
                <HeartIcon className="w-12 h-12 text-red-600 dark:text-red-400" />
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === "users" && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Stats
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Joined
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {users?.map((user) => (
                  <tr key={user.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <Link
                          href={`/profile/${user.username}`}
                          className="flex items-center space-x-3"
                        >
                          {user.avatar ? (
                            <Image
                              src={user.avatar}
                              alt={user.username}
                              width={40}
                              height={40}
                              className="rounded-full"
                            />
                          ) : (
                            <div
                              className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm"
                              style={{
                                backgroundColor: `#${
                                  [
                                    "6366f1",
                                    "ef4444",
                                    "f59e0b",
                                    "10b981",
                                    "3b82f6",
                                    "8b5cf6",
                                    "ec4899",
                                    "14b8a6",
                                    "f97316",
                                    "06b6d4",
                                  ][user.username.charCodeAt(0) % 10]
                                }`,
                              }}
                            >
                              {user.username[0].toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                              {user.name || user.username}
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              @{user.username}
                            </div>
                          </div>
                        </Link>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {user.role === "OWNER" && userRole !== "OWNER" ? (
                        // Show read-only badge for OWNER role when non-owner is viewing
                        <span
                          className={`text-xs px-2 py-1 rounded-full font-semibold ${
                            roleColors[user.role]
                          }`}
                        >
                          Owner
                        </span>
                      ) : (
                        <select
                          value={user.role}
                          onChange={(e) =>
                            updateUserRole(user.id, e.target.value)
                          }
                          className={`text-xs px-2 py-1 rounded-full font-semibold dark:border-gray-600 ${
                            roleColors[user.role]
                          }`}
                          disabled={
                            user.role === "OWNER" && userRole !== "OWNER"
                          }
                        >
                          {userRole === "OWNER" && (
                            <option value="OWNER">Owner</option>
                          )}
                          <option value="SENIOR_DEVELOPER">
                            Senior Developer
                          </option>
                          <option value="DEVELOPER">Developer</option>
                          <option value="ADMIN">Admin</option>
                          <option value="CERTIFIED_ARTIST">
                            Certified Artist
                          </option>
                          <option value="ARTIST">Artist</option>
                          <option value="PLUS">Plus</option>
                          <option value="NORMAL">Normal</option>
                        </select>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {user._count.wallpapers} wallpapers •{" "}
                      {user._count.followers} followers
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <Link
                        href={`/profile/${user.username}`}
                        className="text-green-600 hover:text-green-900"
                      >
                        View Profile
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Wallpapers Tab */}
        {activeTab === "wallpapers" && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Wallpaper
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Stats
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Uploaded
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {wallpapers?.map((wallpaper) => (
                  <tr key={wallpaper.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-3">
                        <Image
                          src={wallpaper.imageUrl}
                          alt={wallpaper.title}
                          width={60}
                          height={80}
                          className="rounded object-cover"
                        />
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {wallpaper.title}
                          </div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            by @{wallpaper.user.username}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {wallpaper.category}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {wallpaper.views} views • {wallpaper.downloads} downloads
                      • {wallpaper._count.likes} likes
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {new Date(wallpaper.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm space-x-3">
                      <Link
                        href={`/wallpaper/${wallpaper.id}`}
                        className="text-green-600 dark:text-green-400 hover:text-green-900 dark:hover:text-green-300"
                      >
                        View
                      </Link>
                      <button
                        onClick={() => deleteWallpaper(wallpaper.id)}
                        className="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Reports Tab */}
        {activeTab === "reports" && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Wallpaper
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Reason
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Reporter
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {reports?.map((report) => (
                  <tr key={report.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-3">
                        <div className="relative">
                          <Image
                            src={report.wallpaper.imageUrl}
                            alt={report.wallpaper.title}
                            width={60}
                            height={80}
                            className="rounded object-cover"
                          />
                          {/* Status Indicator Overlay */}
                          {(report.status === "PENDING" ||
                            report.status === "REVIEWING") && (
                            <div className="absolute inset-0 bg-black/50 rounded flex items-center justify-center">
                              {report.status === "PENDING" && (
                                <ClockIcon
                                  className="w-6 h-6 text-yellow-400"
                                  title="Pending Review"
                                />
                              )}
                              {report.status === "REVIEWING" && (
                                <div className="flex flex-col items-center">
                                  <ClockIcon
                                    className="w-6 h-6 text-blue-400 animate-pulse"
                                    title="Under Review"
                                  />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {report.wallpaper.title}
                          </div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            by @{report.wallpaper.user.username}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 dark:text-gray-100">
                        {report.reason.replace(/_/g, " ")}
                      </div>
                      {report.description && (
                        <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                          {report.description}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-gray-100">
                        @{report.user.username}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          report.status === "PENDING"
                            ? "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400"
                            : report.status === "REVIEWING"
                              ? "bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400"
                              : report.status === "RESOLVED"
                                ? "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400"
                                : "bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300"
                        }`}
                      >
                        {report.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {new Date(report.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <div className="flex items-center space-x-2">
                        <Link
                          href={`/wallpaper/${report.wallpaper.id}`}
                          target="_blank"
                          className="text-green-600 dark:text-green-400 hover:text-green-900 dark:hover:text-green-300 font-medium"
                        >
                          View
                        </Link>

                        {/* Actions Dropdown */}
                        {(report.status === "PENDING" ||
                          report.status === "REVIEWING") && (
                          <DropdownMenu>
                            <DropdownMenuTrigger className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors">
                              <EllipsisVerticalIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="dark:bg-gray-800 dark:border-gray-700">
                              <DropdownMenuLabel className="dark:text-gray-300">
                                Actions
                              </DropdownMenuLabel>
                              <DropdownMenuSeparator className="dark:bg-gray-700" />

                              {report.status === "PENDING" && (
                                <DropdownMenuItem
                                  onClick={() =>
                                    updateReportStatus(report.id, "REVIEWING")
                                  }
                                  className="cursor-pointer dark:text-gray-300 dark:hover:bg-gray-700 dark:focus:bg-gray-700"
                                >
                                  <ClockIcon className="w-4 h-4 mr-2 text-blue-500" />
                                  Start Review
                                </DropdownMenuItem>
                              )}

                              <DropdownMenuItem
                                onClick={() =>
                                  updateReportStatus(report.id, "RESOLVED")
                                }
                                className="cursor-pointer dark:text-gray-300 dark:hover:bg-gray-700 dark:focus:bg-gray-700"
                              >
                                <ShieldCheckIcon className="w-4 h-4 mr-2 text-green-500" />
                                Mark as Resolved
                              </DropdownMenuItem>

                              <DropdownMenuItem
                                onClick={() =>
                                  updateReportStatus(report.id, "DISMISSED")
                                }
                                className="cursor-pointer dark:text-gray-300 dark:hover:bg-gray-700 dark:focus:bg-gray-700"
                              >
                                <svg
                                  className="w-4 h-4 mr-2 text-gray-500"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M6 18L18 6M6 6l12 12"
                                  />
                                </svg>
                                Dismiss
                              </DropdownMenuItem>

                              <DropdownMenuSeparator className="dark:bg-gray-700" />

                              <DropdownMenuItem
                                onClick={() =>
                                  deleteReportedWallpaper(
                                    report.wallpaper.id,
                                    report.wallpaper.title,
                                  )
                                }
                                className="cursor-pointer text-red-600 dark:text-red-400 dark:hover:bg-gray-700 dark:focus:bg-gray-700 focus:text-red-600 dark:focus:text-red-400"
                              >
                                <TrashIcon className="w-4 h-4 mr-2" />
                                Delete Wallpaper
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {reports?.length === 0 && (
              <div className="text-center py-12">
                <p className="text-gray-500 dark:text-gray-400">
                  No reports found
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delete Wallpaper Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="dark:bg-gray-800 dark:border-gray-700">
          <AlertDialogHeader>
            <AlertDialogTitle className="dark:text-gray-100">
              Delete Wallpaper
            </AlertDialogTitle>
            <AlertDialogDescription className="dark:text-gray-300">
              Are you sure you want to permanently delete{" "}
              <span className="font-semibold">
                &quot;{wallpaperToDelete?.title}&quot;
              </span>
              ? This action cannot be undone and will remove the wallpaper from
              Cloudinary and the database.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="my-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Reason for deletion (optional)
            </label>
            <Textarea
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              placeholder="Provide a reason for deleting this wallpaper..."
              className="dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 dark:placeholder-gray-400"
              rows={3}
            />
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={isDeleting}
              className="dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteWallpaper}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {isDeleting ? (
                <>
                  <Spinner />
                  Deleting...
                </>
              ) : (
                "Delete Wallpaper"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
