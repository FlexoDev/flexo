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
  ChevronDownIcon,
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
  NORMAL: "bg-gray-600 text-white dark:bg-gray-900 dark:text-gray-200",
};

const roleLabels: Record<string, string> = {
  OWNER: "Owner",
  SENIOR_DEVELOPER: "Senior Developer",
  DEVELOPER: "Developer",
  ADMIN: "Admin",
  CERTIFIED_ARTIST: "Certified Artist",
  ARTIST: "Artist",
  PLUS: "Plus",
  NORMAL: "Normal",
};

const roleDropdownOptions = [
  { value: "SENIOR_DEVELOPER", label: roleLabels.SENIOR_DEVELOPER },
  { value: "DEVELOPER", label: roleLabels.DEVELOPER },
  { value: "ADMIN", label: roleLabels.ADMIN },
  { value: "CERTIFIED_ARTIST", label: roleLabels.CERTIFIED_ARTIST },
  { value: "ARTIST", label: roleLabels.ARTIST },
  { value: "PLUS", label: roleLabels.PLUS },
  { value: "NORMAL", label: roleLabels.NORMAL },
];

const reportStatusClasses: Record<string, string> = {
  PENDING:
    "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  REVIEWING: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  RESOLVED:
    "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  DISMISSED: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300",
};

const avatarPalette = [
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
];

const getAvatarColor = (username: string) =>
  `#${avatarPalette[username.charCodeAt(0) % avatarPalette.length]}`;

const formatDate = (value: string) => new Date(value).toLocaleDateString();

const getReportStatusClasses = (status: string) =>
  `px-2 inline-flex items-center justify-center rounded-full text-xs font-semibold leading-5 ${
    reportStatusClasses[status] ||
    "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
  }`;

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
          "x-api-key": process.env.NEXT_PUBLIC_API_MASTER_KEY || "",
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
          "x-api-key": process.env.NEXT_PUBLIC_API_MASTER_KEY || "",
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
          "x-api-key": process.env.NEXT_PUBLIC_API_MASTER_KEY || "",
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
          "x-api-key": process.env.NEXT_PUBLIC_API_MASTER_KEY || "",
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
    adminNotes?: string
  ) => {
    try {
      await fetch("/api/admin/reports", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.NEXT_PUBLIC_API_MASTER_KEY || "",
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
          "x-api-key": process.env.NEXT_PUBLIC_API_MASTER_KEY || "",
        },
        body: JSON.stringify({ role: newRole }),
      });
      await loadUsers();
    } catch (error) {
      console.error("Error updating role:", error);
    }
  };

  const RoleControl = ({
    user,
    className = "",
  }: {
    user: User;
    className?: string;
  }) => {
    const isOwnerLocked = user.role === "OWNER" && userRole !== "OWNER";
    const roleClass = roleColors[user.role] || roleColors.NORMAL;
    const roleName = roleLabels[user.role] || user.role;

    if (isOwnerLocked) {
      return (
        <span
          className={`inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-semibold ${roleClass} ${className}`}
        >
          Owner
        </span>
      );
    }

    const availableRoles =
      userRole === "OWNER"
        ? [{ value: "OWNER", label: roleLabels.OWNER }, ...roleDropdownOptions]
        : roleDropdownOptions;

    const triggerClasses = [
      "inline-flex items-center justify-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition-colors",
      roleClass,
      className,
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className={triggerClasses}
            aria-label={`Change role for ${user.username}`}
          >
            <span>{roleName}</span>
            <ChevronDownIcon className="h-3.5 w-3.5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          className="w-48 dark:border-gray-700 dark:bg-gray-800"
        >
          <DropdownMenuLabel className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Assign role
          </DropdownMenuLabel>
          <DropdownMenuSeparator className="dark:bg-gray-700" />
          {availableRoles.map((role) => (
            <DropdownMenuItem
              key={role.value}
              onSelect={(event) => {
                event.preventDefault();
                if (role.value !== user.role) {
                  updateUserRole(user.id, role.value);
                }
              }}
              className={`flex cursor-pointer items-center justify-between text-sm dark:text-gray-200 ${
                role.value === user.role
                  ? "bg-gray-100 text-gray-900 dark:bg-gray-700 dark:text-white"
                  : ""
              }`}
            >
              <span>{role.label}</span>
              {role.value === user.role && (
                <span className="text-xs text-green-500">Current</span>
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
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
    wallpaperTitle: string
  ) => {
    setWallpaperToDelete({ id: wallpaperId, title: wallpaperTitle });
    setDeleteDialogOpen(true);
  };

  const ReportActionMenu = ({ report }: { report: Report }) => {
    if (!(report.status === "PENDING" || report.status === "REVIEWING")) {
      return null;
    }

    return (
      <DropdownMenu>
        <DropdownMenuTrigger className="rounded p-1 transition-colors hover:bg-gray-100 dark:hover:bg-gray-700">
          <EllipsisVerticalIcon className="h-5 w-5 text-gray-600 dark:text-gray-400" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="dark:border-gray-700 dark:bg-gray-800">
          <DropdownMenuLabel className="dark:text-gray-300">
            Actions
          </DropdownMenuLabel>
          <DropdownMenuSeparator className="dark:bg-gray-700" />

          {report.status === "PENDING" && (
            <DropdownMenuItem
              onClick={() => updateReportStatus(report.id, "REVIEWING")}
              className="cursor-pointer dark:text-gray-300 dark:hover:bg-gray-700 dark:focus:bg-gray-700"
            >
              <ClockIcon className="mr-2 h-4 w-4 text-blue-500" />
              Start Review
            </DropdownMenuItem>
          )}

          <DropdownMenuItem
            onClick={() => updateReportStatus(report.id, "RESOLVED")}
            className="cursor-pointer dark:text-gray-300 dark:hover:bg-gray-700 dark:focus:bg-gray-700"
          >
            <ShieldCheckIcon className="mr-2 h-4 w-4 text-green-500" />
            Mark as Resolved
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() => updateReportStatus(report.id, "DISMISSED")}
            className="cursor-pointer dark:text-gray-300 dark:hover:bg-gray-700 dark:focus:bg-gray-700"
          >
            <svg
              className="mr-2 h-4 w-4 text-gray-500"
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
                report.wallpaper.title
              )
            }
            className="cursor-pointer text-red-600 focus:text-red-600 dark:text-red-400 dark:hover:bg-gray-700 dark:focus:bg-gray-700 dark:focus:text-red-400"
          >
            <TrashIcon className="mr-2 h-4 w-4" />
            Delete Wallpaper
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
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
    <div className="min-h-screen bg-gray-50 py-8 dark:bg-gray-900 sm:py-12">
      <div className="mx-auto w-full max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-3">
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
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="-mb-px flex flex-wrap gap-3">
            <button
              onClick={() => setActiveTab("stats")}
              className={`${
                activeTab === "stats"
                  ? "border-green-500 text-green-600 dark:text-green-400"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600"
              } flex min-w-[140px] flex-1 items-center justify-center gap-2 whitespace-nowrap border-b-2 px-2 py-3 text-sm font-medium transition-colors sm:flex-none sm:px-4`}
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
              } flex min-w-[140px] flex-1 items-center justify-center gap-2 whitespace-nowrap border-b-2 px-2 py-3 text-sm font-medium transition-colors sm:flex-none sm:px-4`}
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
              } flex min-w-[140px] flex-1 items-center justify-center gap-2 whitespace-nowrap border-b-2 px-2 py-3 text-sm font-medium transition-colors sm:flex-none sm:px-4`}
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
              } flex min-w-[140px] flex-1 items-center justify-center gap-2 whitespace-nowrap border-b-2 px-2 py-3 text-sm font-medium transition-colors sm:flex-none sm:px-4`}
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
          <div className="overflow-hidden rounded-2xl bg-white shadow dark:bg-gray-800">
            {users?.length ? (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-300">
                          User
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-300">
                          Role
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-300">
                          Stats
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-300">
                          Joined
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-300">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 bg-white dark:divide-gray-700 dark:bg-gray-800">
                      {users.map((user) => (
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
                                    className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold text-white"
                                    style={{
                                      backgroundColor: getAvatarColor(
                                        user.username
                                      ),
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
                            <RoleControl user={user} />
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                            {user._count.wallpapers} wallpapers •{" "}
                            {user._count.followers} followers
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                            {formatDate(user.createdAt)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            <Link
                              href={`/profile/${user.username}`}
                              className="font-medium text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300"
                            >
                              View Profile
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="divide-y divide-gray-100 dark:divide-gray-700 md:hidden">
                  {users.map((user) => (
                    <div key={user.id} className="flex flex-col gap-4 p-4">
                      <Link
                        href={`/profile/${user.username}`}
                        className="flex items-center gap-3"
                      >
                        {user.avatar ? (
                          <Image
                            src={user.avatar}
                            alt={user.username}
                            width={48}
                            height={48}
                            className="rounded-full"
                          />
                        ) : (
                          <div
                            className="flex h-12 w-12 items-center justify-center rounded-full text-base font-semibold text-white"
                            style={{
                              backgroundColor: getAvatarColor(user.username),
                            }}
                          >
                            {user.username[0].toUpperCase()}
                          </div>
                        )}
                        <div>
                          <p className="text-base font-semibold text-gray-900 dark:text-gray-100">
                            {user.name || user.username}
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            @{user.username}
                          </p>
                        </div>
                      </Link>

                      <div className="flex flex-col gap-3 text-sm">
                        <RoleControl
                          user={user}
                          className="w-full justify-center text-center"
                        />
                        <div className="flex flex-wrap gap-x-4 gap-y-2 text-gray-600 dark:text-gray-300">
                          <span>{user._count.wallpapers} wallpapers</span>
                          <span>{user._count.followers} followers</span>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Joined {formatDate(user.createdAt)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                        <Link
                          href={`mailto:${user.email}`}
                          className="break-all text-gray-500 hover:text-gray-700 dark:text-gray-300 dark:hover:text-gray-100"
                        >
                          {user.email}
                        </Link>
                        <Link
                          href={`/profile/${user.username}`}
                          className="font-semibold text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-200"
                        >
                          View Profile
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                No users found
              </div>
            )}
          </div>
        )}

        {/* Wallpapers Tab */}
        {activeTab === "wallpapers" && (
          <div className="overflow-hidden rounded-2xl bg-white shadow dark:bg-gray-800">
            {wallpapers?.length ? (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-300">
                          Wallpaper
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-300">
                          Category
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-300">
                          Stats
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-300">
                          Uploaded
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-300">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 bg-white dark:divide-gray-700 dark:bg-gray-800">
                      {wallpapers.map((wallpaper) => (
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
                            {wallpaper.views} views • {wallpaper.downloads}{" "}
                            downloads • {wallpaper._count.likes} likes
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                            {formatDate(wallpaper.createdAt)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm space-x-3">
                            <Link
                              href={`/wallpaper/${wallpaper.id}`}
                              className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300"
                            >
                              View
                            </Link>
                            <button
                              onClick={() => deleteWallpaper(wallpaper.id)}
                              className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="divide-y divide-gray-100 dark:divide-gray-700 md:hidden">
                  {wallpapers.map((wallpaper) => (
                    <div key={wallpaper.id} className="flex flex-col gap-4 p-4">
                      <div className="flex items-start gap-4">
                        <Image
                          src={wallpaper.imageUrl}
                          alt={wallpaper.title}
                          width={96}
                          height={128}
                          className="h-28 w-20 shrink-0 rounded object-cover"
                        />
                        <div className="flex-1">
                          <p className="text-base font-semibold text-gray-900 dark:text-gray-100">
                            {wallpaper.title}
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            by @{wallpaper.user.username}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {wallpaper.category} • Uploaded{" "}
                            {formatDate(wallpaper.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-gray-600 dark:text-gray-300">
                        <span>{wallpaper.views} views</span>
                        <span>{wallpaper.downloads} downloads</span>
                        <span>{wallpaper._count.likes} likes</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-sm">
                        <Link
                          href={`/wallpaper/${wallpaper.id}`}
                          className="font-semibold text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-200"
                        >
                          View
                        </Link>
                        <button
                          onClick={() => deleteWallpaper(wallpaper.id)}
                          className="font-semibold text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-200"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                No wallpapers found
              </div>
            )}
          </div>
        )}

        {/* Reports Tab */}
        {activeTab === "reports" && (
          <div className="overflow-hidden rounded-2xl bg-white shadow dark:bg-gray-800">
            {reports?.length ? (
              <>
                <div className="hidden overflow-x-auto md:block">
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
                      {reports.map((report) => (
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
                              className={getReportStatusClasses(report.status)}
                            >
                              {report.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                            {formatDate(report.createdAt)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            <div className="flex items-center space-x-2">
                              <Link
                                href={`/wallpaper/${report.wallpaper.id}`}
                                target="_blank"
                                className="font-medium text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300"
                              >
                                View
                              </Link>
                              <ReportActionMenu report={report} />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="divide-y divide-gray-100 dark:divide-gray-700 md:hidden">
                  {reports.map((report) => (
                    <div key={report.id} className="flex flex-col gap-4 p-4">
                      <div className="flex items-start gap-4">
                        <div className="relative">
                          <Image
                            src={report.wallpaper.imageUrl}
                            alt={report.wallpaper.title}
                            width={96}
                            height={128}
                            className="h-28 w-20 rounded object-cover"
                          />
                          {(report.status === "PENDING" ||
                            report.status === "REVIEWING") && (
                            <div className="absolute inset-0 flex items-center justify-center rounded bg-black/50">
                              {report.status === "PENDING" ? (
                                <ClockIcon
                                  className="h-5 w-5 text-yellow-400"
                                  title="Pending Review"
                                />
                              ) : (
                                <ClockIcon
                                  className="h-5 w-5 animate-pulse text-blue-400"
                                  title="Under Review"
                                />
                              )}
                            </div>
                          )}
                        </div>
                        <div className="flex-1 space-y-1">
                          <p className="text-base font-semibold text-gray-900 dark:text-gray-100">
                            {report.wallpaper.title}
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            by @{report.wallpaper.user.username}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            Reporter: @{report.user.username}
                          </p>
                        </div>
                        <span className={getReportStatusClasses(report.status)}>
                          {report.status}
                        </span>
                      </div>

                      <div className="text-sm text-gray-900 dark:text-gray-100">
                        Reason: {report.reason.replace(/_/g, " ")}
                        {report.description && (
                          <p className="mt-1 text-gray-500 dark:text-gray-400">
                            {report.description}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500 dark:text-gray-400">
                        <span>Submitted {formatDate(report.createdAt)}</span>
                        <Link
                          href={`/wallpaper/${report.wallpaper.id}`}
                          target="_blank"
                          className="font-semibold text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-200"
                        >
                          View Wallpaper
                        </Link>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-sm">
                        <ReportActionMenu report={report} />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                No reports found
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
