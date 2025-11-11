"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { notFound, useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  PencilIcon,
  UserPlusIcon,
  UserMinusIcon,
} from "@heroicons/react/24/outline";
import WallpaperCard from "@/components/WallpaperCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { useToast } from "@/components/ToastProvider";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface User {
  id: string;
  username: string;
  name: string | null;
  bio: string | null;
  avatar: string | null;
  role: string;
  createdAt: string;
  _count: {
    wallpapers: number;
    followers: number;
    following: number;
  };
}

interface Wallpaper {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string;
  category: string;
  tags: string[];
  width: number;
  height: number;
  user: {
    id: string;
    username: string;
    name: string | null;
    avatar: string | null;
    role?: string;
  };
  _count: {
    likes: number;
    comments: number;
    downloadRecords: number;
  };
  status?: string | null;
}

export default function ProfilePage() {
  const params = useParams();
  const username = params?.username as string;
  const { data: session } = useSession();
  const [user, setUser] = useState<User | null>(null);
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);

  // Edit profile modal state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  // Alert dialog for unfollow confirmation
  const [showUnfollowDialog, setShowUnfollowDialog] = useState(false);

  useEffect(() => {
    async function fetchProfile() {
      try {
        const res = await fetch(`/api/users/${username}`, {
          headers: {
            "x-api-key": process.env.NEXT_PUBLIC_API_MASTER_KEY || "",
          },
        });
        if (!res.ok) {
          const errorData = await res.text();
          console.error("API Error:", res.status, errorData);
          if (res.status === 404) {
            notFound();
          }
          throw new Error(`Failed to fetch profile: ${res.status}`);
        }
        const data = await res.json();
        setUser(data.user);
        setWallpapers(data.wallpapers);
        setFollowerCount(data.user._count.followers);

        // Check if current user is following this profile
        if (session?.user) {
          const followRes = await fetch(`/api/users/${username}/follow-status`);
          if (followRes.ok) {
            const followData = await followRes.json();
            setIsFollowing(followData.isFollowing);
          }
        }
      } catch (error) {
        console.error("Error fetching profile:", error);
      } finally {
        setLoading(false);
      }
    }

    if (username) {
      fetchProfile();
    }
  }, [username, session]);

  const handleFollowToggle = async () => {
    if (!session?.user) {
      // Redirect to login if not authenticated
      window.location.href = "/login";
      return;
    }

    // Show confirmation dialog for unfollow
    if (isFollowing) {
      setShowUnfollowDialog(true);
      return;
    }

    // Follow directly without confirmation
    await performFollowToggle();
  };

  const performFollowToggle = async () => {
    setFollowLoading(true);
    try {
      const res = await fetch(`/api/users/${username}/follow`, {
        method: "POST",
      });

      if (res.ok) {
        const data = await res.json();
        setIsFollowing(data.following);
        setFollowerCount((prev) => (data.following ? prev + 1 : prev - 1));

        // Show success toast
        showToast({
          type: "success",
          title: data.following
            ? `Following @${username}`
            : `Unfollowed @${username}`,
          description: data.following
            ? "You'll see their uploads in your feed"
            : "You can always follow them again later",
        });
      } else {
        // Show error toast
        showToast({
          type: "error",
          title: "Failed to update follow status",
          description: "Please try again.",
        });
      }
    } catch (error) {
      console.error("Error toggling follow:", error);
      showToast({
        type: "error",
        title: "Something went wrong",
        description: "Please try again.",
      });
    } finally {
      setFollowLoading(false);
      setShowUnfollowDialog(false);
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onload = () => setAvatarPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleEditProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditLoading(true);
    setEditError("");

    try {
      let avatarUrl = user?.avatar;

      // Upload avatar to Cloudinary if a file was selected
      if (avatarFile) {
        const formData = new FormData();
        formData.append("file", avatarFile);

        const uploadRes = await fetch("/api/upload/avatar", {
          method: "POST",
          body: formData,
        });

        if (!uploadRes.ok) {
          const errorData = await uploadRes.json();
          console.error("Avatar upload error:", errorData);
          throw new Error(errorData.error || "Failed to upload avatar");
        }

        const uploadData = await uploadRes.json();
        avatarUrl = uploadData.url;
      }

      const res = await fetch("/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          bio: editBio,
          avatar: avatarUrl,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to update profile");
      }

      const data = await res.json();
      setUser((prev) =>
        prev
          ? {
              ...prev,
              name: data.user.name,
              bio: data.user.bio,
              avatar: data.user.avatar,
            }
          : null,
      );

      // Show success toast
      showToast({
        type: "success",
        title: "Profile updated successfully!",
      });

      setTimeout(() => {
        setIsEditOpen(false);
        setAvatarFile(null);
        setAvatarPreview(null);
      }, 1500);
    } catch (error) {
      console.error("Profile update error:", error);
      // Show error toast
      showToast({
        type: "error",
        title: "Failed to update profile",
        description:
          error instanceof Error ? error.message : "Please try again.",
      });
      setEditError(
        error instanceof Error
          ? error.message
          : "Failed to update profile. Please try again.",
      );
    } finally {
      setEditLoading(false);
    }
  };

  const openEditDialog = () => {
    setEditName(user?.name || "");
    setEditBio(user?.bio || "");
    setAvatarFile(null);
    setAvatarPreview(null);
    setEditError("");
    setIsEditOpen(true);
  };
  const { showToast } = useToast();

  if (loading) {
    return (
      <div className="relative min-h-screen overflow-hidden bg-linear-to-b from-slate-100 via-white to-slate-200 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.15),transparent)] dark:bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.25),transparent)]" />
        <div className="relative flex min-h-screen items-center justify-center px-6 py-16">
          <div className="w-full max-w-md rounded-3xl border border-slate-200/70 bg-white/80 p-10 text-center shadow-[0_25px_70px_rgba(148,163,184,0.35)] backdrop-blur-xl dark:border-white/10 dark:bg-white/5 dark:shadow-[0_25px_70px_rgba(15,23,42,0.55)]">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-400/10 dark:border-emerald-400/50 dark:bg-emerald-400/10">
              <Spinner className="h-8 w-8 text-emerald-500 dark:text-emerald-300" />
            </div>

            <p className="text-lg font-semibold tracking-wide text-slate-900 dark:text-white">
              Loading profile
            </p>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Fetching user details and wallpapers...
            </p>

            <div className="mt-8 h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
              <span className="block h-full animate-[pulse_1.2s_ease-in-out_infinite] bg-emerald-500/80 dark:bg-emerald-400/80" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // Check if viewing own profile - compare username instead of id
  const isOwnProfile =
    session?.user &&
    user.username === (session.user as { username?: string }).username;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Profile Header */}
      <div className="bg-white dark:bg-gray-800 shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row items-center md:items-start space-y-4 md:space-y-0 md:space-x-8">
            {user.avatar ? (
              <Image
                src={user.avatar}
                alt={user.username}
                width={128}
                height={128}
                className="rounded-full"
                unoptimized
              />
            ) : (
              <div className="w-32 h-32 rounded-full bg-green-500 dark:bg-green-600 flex items-center justify-center text-white text-5xl font-bold">
                {user.username[0].toUpperCase()}
              </div>
            )}

            <div className="flex-1 text-center md:text-left">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-3 justify-center md:justify-start mb-2">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                      {user.name || user.username}
                    </h1>
                    {user.role !== "NORMAL" && (
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          user.role === "OWNER"
                            ? "bg-purple-600 text-white"
                            : user.role === "ADMIN"
                              ? "bg-red-600 text-white"
                              : user.role === "CERTIFIED_ARTIST"
                                ? "bg-blue-600 text-white"
                                : user.role === "ARTIST"
                                  ? "bg-green-600 text-white"
                                  : user.role === "SENIOR_DEVELOPER"
                                    ? "bg-teal-500 text-white"
                                    : user.role === "DEVELOPER"
                                      ? "bg-cyan-500 text-white"
                                      : user.role === "PLUS"
                                        ? "bg-yellow-600 text-white"
                                        : "bg-gray-600 text-white"
                        }`}
                      >
                        {user.role.replace("_", " ")}
                      </span>
                    )}
                  </div>
                  <p className="text-gray-600 text-lg mb-4">@{user.username}</p>
                </div>

                {isOwnProfile ? (
                  <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
                    <DialogTrigger asChild>
                      <Button
                        onClick={openEditDialog}
                        variant="outline"
                        className="flex items-center gap-2 dark:text-white dark:bg-gray-700 dark:border-gray-600 dark:hover:bg-gray-600"
                      >
                        <PencilIcon className="w-5 h-5" />
                        Edit Profile
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[500px]">
                      <form onSubmit={handleEditProfile}>
                        <DialogHeader>
                          <DialogTitle>Edit Profile</DialogTitle>
                          <DialogDescription>
                            Make changes to your profile here. Click save when
                            you&apos;re done.
                          </DialogDescription>
                        </DialogHeader>

                        <div className="grid gap-4 py-4">
                          {editError && (
                            <Alert variant="destructive">
                              <AlertDescription>{editError}</AlertDescription>
                            </Alert>
                          )}

                          <div className="space-y-2">
                            <label
                              htmlFor="avatar"
                              className="text-sm font-medium"
                            >
                              Profile Picture
                            </label>
                            <div className="flex items-center gap-4">
                              {avatarPreview ? (
                                <Image
                                  src={avatarPreview}
                                  alt="Avatar preview"
                                  width={80}
                                  height={80}
                                  className="rounded-full object-cover"
                                  unoptimized
                                />
                              ) : user?.avatar ? (
                                <Image
                                  src={user.avatar}
                                  alt={user.username}
                                  width={80}
                                  height={80}
                                  className="rounded-full object-cover"
                                  unoptimized
                                />
                              ) : (
                                <div className="w-20 h-20 rounded-full bg-green-500 dark:bg-green-600 flex items-center justify-center text-white font-bold text-2xl">
                                  {user?.username?.[0]?.toUpperCase()}
                                </div>
                              )}
                              <div className="flex-1">
                                <Input
                                  id="avatar"
                                  type="file"
                                  accept="image/*"
                                  onChange={handleAvatarChange}
                                  className="cursor-pointer"
                                />
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                  JPG, PNG or GIF. Max 10MB.
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <label
                              htmlFor="name"
                              className="text-sm font-medium"
                            >
                              Display Name
                            </label>
                            <Input
                              id="name"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              placeholder="Your display name"
                            />
                          </div>

                          <div className="space-y-2">
                            <label
                              htmlFor="bio"
                              className="text-sm font-medium"
                            >
                              Bio
                            </label>
                            <Textarea
                              id="bio"
                              value={editBio}
                              onChange={(e) => setEditBio(e.target.value)}
                              placeholder="Tell us about yourself..."
                              rows={4}
                            />
                          </div>
                        </div>

                        <DialogFooter>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsEditOpen(false)}
                            disabled={editLoading}
                          >
                            Cancel
                          </Button>
                          <Button
                            type="submit"
                            disabled={editLoading}
                            className="bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-600"
                          >
                            {editLoading && <Spinner className="mr-2 size-4" />}
                            {editLoading ? "Saving..." : "Save Changes"}
                          </Button>
                        </DialogFooter>
                      </form>
                    </DialogContent>
                  </Dialog>
                ) : session ? (
                  <>
                    <Button
                      onClick={handleFollowToggle}
                      disabled={followLoading}
                      className={`flex items-center gap-2 ${
                        isFollowing
                          ? "bg-gray-200 hover:bg-gray-300 text-gray-700 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200"
                          : "bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-600 text-white"
                      }`}
                    >
                      {followLoading ? (
                        <>
                          <Spinner className="size-5" />
                          <span>
                            {isFollowing ? "Unfollowing..." : "Following..."}
                          </span>
                        </>
                      ) : (
                        <>
                          {isFollowing ? (
                            <>
                              <UserMinusIcon className="w-5 h-5" />
                              <span>Unfollow</span>
                            </>
                          ) : (
                            <>
                              <UserPlusIcon className="w-5 h-5" />
                              <span>Follow</span>
                            </>
                          )}
                        </>
                      )}
                    </Button>

                    {/* Unfollow Confirmation Dialog */}
                    <AlertDialog
                      open={showUnfollowDialog}
                      onOpenChange={setShowUnfollowDialog}
                    >
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            Unfollow @{user.username}?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            Their wallpapers will no longer show up in your
                            feed. You can always follow them again later.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={performFollowToggle}
                            className="bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-600"
                          >
                            Unfollow
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </>
                ) : (
                  <Link
                    href="/login"
                    className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg font-medium transition-colors"
                  >
                    <UserPlusIcon className="w-5 h-5" />
                    <span>Follow</span>
                  </Link>
                )}
              </div>

              {user.bio && (
                <p className="text-gray-700 dark:text-gray-300 mb-4 max-w-2xl">
                  {user.bio}
                </p>
              )}

              <div className="flex justify-center md:justify-start space-x-8 text-center">
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {user._count.wallpapers}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Wallpapers
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {followerCount}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Followers
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {user._count.following}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Following
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Member since{" "}
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span>
                        {new Date(user.createdAt).toLocaleDateString("en-US", {
                          month: "long",
                          year: "numeric",
                        })}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>
                        {new Date(user.createdAt).toLocaleDateString("en-US", {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Wallpapers Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6">
          Wallpapers by {user.name || user.username}
        </h2>

        {wallpapers.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {wallpapers.map((wallpaper: (typeof wallpapers)[0]) => (
              <WallpaperCard key={wallpaper.id} {...wallpaper} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-lg shadow dark:bg-gray-800">
            <p className="text-gray-500 text-lg mb-4 dark:text-gray-400">
              No wallpapers uploaded yet
            </p>
            {isOwnProfile && (
              <Link
                href="/upload"
                className="bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700 inline-block"
              >
                Upload Your First Wallpaper
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
