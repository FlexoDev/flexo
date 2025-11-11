"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  HeartIcon,
  ArrowDownTrayIcon,
  ChatBubbleLeftIcon,
  FlagIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";
import { HeartIcon as HeartSolidIcon } from "@heroicons/react/24/solid";
import { format } from "date-fns";
import WallpaperCard from "@/components/WallpaperCard";
import RoleBadge from "@/components/RoleBadge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ClipboardCheckIcon, ShieldHalfIcon, CircleX } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";

interface Comment {
  id: string;
  content: string;
  createdAt: string;
  user: {
    id: string;
    username: string;
    name: string | null;
    avatar: string | null;
    role?: string;
  };
  replies?: Comment[];
}

interface Wallpaper {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string;
  width: number;
  height: number;
  category: string;
  tags: string;
  views: number;
  downloads: number;
  createdAt: string;
  // EXIF data
  camera: string | null;
  lens: string | null;
  focalLength: string | null;
  aperture: string | null;
  shutterSpeed: string | null;
  iso: string | null;
  software: string | null;
  dateTaken: string | null;
  user: {
    id: string;
    username: string;
    name: string | null;
    avatar: string | null;
    role?: string;
  };
  comments: Comment[];
  _count: {
    likes: number;
    comments: number;
    downloadRecords: number;
  };
  status?: string | null;
}

export default function WallpaperDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const [wallpaper, setWallpaper] = useState<Wallpaper | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLiked, setIsLiked] = useState(false);
  const [likes, setLikes] = useState(0);
  const [comment, setComment] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [relatedWallpapers, setRelatedWallpapers] = useState<Wallpaper[]>([]);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");

  // Report modal state
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDescription, setReportDescription] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);
  const [showCopyAlert, setShowCopyAlert] = useState(false);
  const [showReportAlert, setShowReportAlert] = useState(false);
  const [showReportFailedAlert, setShowReportFailedAlert] = useState(false);
  const [isCopyAlertClosing, setIsCopyAlertClosing] = useState(false);
  const [isReportAlertClosing, setIsReportAlertClosing] = useState(false);
  const [isReportFailedAlertClosing, setIsReportFailedAlertClosing] =
    useState(false);

  useEffect(() => {
    const loadWallpaper = async () => {
      try {
        const res = await fetch(`/api/wallpapers/${params.id}`, {
          headers: {
            "x-api-key": process.env.NEXT_PUBLIC_API_MASTER_KEY || "",
          },
        });
        if (!res.ok) {
          console.error("Failed to fetch wallpaper:", res.status);
          setLoading(false);
          return;
        }
        const data = await res.json();
        if (!data || !data._count) {
          console.error("Invalid wallpaper data:", data);
          setLoading(false);
          return;
        }
        setWallpaper(data);
        setLikes(data._count.likes);

        // Load related wallpapers based on tags
        if (data.tags) {
          let tags: string[] = [];
          try {
            // Try to parse as JSON array
            tags = JSON.parse(data.tags);
          } catch {
            // If parsing fails, treat as comma-separated string
            tags = data.tags
              .split(",")
              .map((tag: string) => tag.trim())
              .filter((tag: string) => tag.length > 0);
          }

          if (tags.length > 0) {
            const firstTag = tags[0].trim();
            const relatedRes = await fetch(
              `/api/wallpapers?tag=${encodeURIComponent(firstTag)}&limit=4`,
              {
                headers: {
                  "x-api-key": process.env.NEXT_PUBLIC_API_MASTER_KEY || "",
                },
              },
            );
            const relatedData = await relatedRes.json();
            // Filter out the current wallpaper
            setRelatedWallpapers(
              relatedData.wallpapers.filter((w: Wallpaper) => w.id !== data.id),
            );
          }
        }
      } catch (error) {
        console.error("Error fetching wallpaper:", error);
      } finally {
        setLoading(false);
      }
    };

    loadWallpaper();
  }, [params.id]);

  const fetchWallpaper = async () => {
    try {
      const res = await fetch(`/api/wallpapers/${params.id}`, {
        headers: {
          "x-api-key": process.env.NEXT_PUBLIC_API_MASTER_KEY || "",
        },
      });
      const data = await res.json();
      setWallpaper(data);
      setLikes(data._count.likes);
    } catch (error) {
      console.error("Error fetching wallpaper:", error);
    }
  };

  const handleLike = async () => {
    if (!session) {
      router.push("/login");
      return;
    }

    try {
      const res = await fetch(`/api/wallpapers/${params.id}/like`, {
        method: "POST",
      });
      const data = await res.json();
      setIsLiked(data.liked);
      setLikes((prev) => (data.liked ? prev + 1 : prev - 1));
    } catch (error) {
      console.error("Error liking wallpaper:", error);
    }
  };

  const handleDownload = async () => {
    if (!session) {
      router.push("/login");
      return;
    }

    try {
      // Record the download
      await fetch(`/api/wallpapers/${params.id}/download`, {
        method: "POST",
      });

      if (wallpaper) {
        // Fetch the image as a blob
        const response = await fetch(wallpaper.imageUrl);
        const blob = await response.blob();

        // Create a blob URL and trigger download
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = `${wallpaper.title}.jpg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Clean up the blob URL
        URL.revokeObjectURL(blobUrl);
      }
    } catch (error) {
      console.error("Error downloading wallpaper:", error);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      router.push("/login");
      return;
    }

    if (!comment.trim()) return;

    setSubmittingComment(true);
    try {
      const res = await fetch(`/api/wallpapers/${params.id}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content: comment }),
      });

      if (res.ok) {
        setComment("");
        fetchWallpaper();
      }
    } catch (error) {
      console.error("Error submitting comment:", error);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleReplySubmit = async (parentId: string) => {
    if (!session) {
      router.push("/login");
      return;
    }

    if (!replyContent.trim()) return;

    setSubmittingComment(true);
    try {
      const res = await fetch(`/api/wallpapers/${params.id}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content: replyContent, parentId }),
      });

      if (res.ok) {
        setReplyContent("");
        setReplyingTo(null);
        fetchWallpaper();
      }
    } catch (error) {
      console.error("Error submitting reply:", error);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleReportSubmit = async () => {
    if (!session) {
      router.push("/login");
      return;
    }

    if (!reportReason) {
      return;
    }

    setSubmittingReport(true);
    try {
      const res = await fetch(`/api/wallpapers/${params.id}/report`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reason: reportReason,
          description: reportDescription,
        }),
      });

      if (res.ok) {
        setReportModalOpen(false);
        setReportReason("");
        setReportDescription("");

        // Show success toast alert
        setShowReportAlert(true);
        setIsReportAlertClosing(false);
        setTimeout(() => {
          setIsReportAlertClosing(true);
          setTimeout(() => {
            setShowReportAlert(false);
            setIsReportAlertClosing(false);
          }, 300);
        }, 2700);
      } else {
        // Show failed toast alert
        setReportModalOpen(false);
        setShowReportFailedAlert(true);
        setIsReportFailedAlertClosing(false);
        setTimeout(() => {
          setIsReportFailedAlertClosing(true);
          setTimeout(() => {
            setShowReportFailedAlert(false);
            setIsReportFailedAlertClosing(false);
          }, 300);
        }, 2700);
      }
    } catch (error) {
      console.error("Error submitting report:", error);
      // Show failed toast alert on exception
      setReportModalOpen(false);
      setShowReportFailedAlert(true);
      setIsReportFailedAlertClosing(false);
      setTimeout(() => {
        setIsReportFailedAlertClosing(true);
        setTimeout(() => {
          setShowReportFailedAlert(false);
          setIsReportFailedAlertClosing(false);
        }, 300);
      }, 2700);
    } finally {
      setSubmittingReport(false);
    }
  };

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
              Loading wallpaper
            </p>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Fetching wallpaper details and comments...
            </p>

            <div className="mt-8 h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
              <span className="block h-full animate-[pulse_1.2s_ease-in-out_infinite] bg-emerald-500/80 dark:bg-emerald-400/80" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!wallpaper) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-gray-600 dark:text-gray-400">
          Wallpaper not found
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden">
              <div className="relative w-full" style={{ paddingBottom: "75%" }}>
                <Image
                  src={wallpaper.imageUrl}
                  alt={wallpaper.title}
                  fill
                  className="object-contain bg-gray-100 dark:bg-gray-900"
                  priority
                />
              </div>

              <div className="p-6">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                    {wallpaper.title}
                  </h1>

                  {/* Status Badge */}
                  {wallpaper.status === "REVIEWING" && (
                    <div className="flex items-center gap-1.5 bg-blue-500 dark:bg-blue-600 px-3 py-1.5 rounded-full shadow-md shrink-0">
                      <ClockIcon className="w-4 h-4 text-white animate-pulse" />
                      <span className="text-white text-sm font-medium">
                        Under Review
                      </span>
                    </div>
                  )}

                  {wallpaper.status === "PENDING" && (
                    <div className="flex items-center gap-1.5 bg-yellow-500 dark:bg-yellow-600 px-3 py-1.5 rounded-full shadow-md shrink-0">
                      <ClockIcon className="w-4 h-4 text-white" />
                      <span className="text-white text-sm font-medium">
                        Pending
                      </span>
                    </div>
                  )}
                </div>

                {wallpaper.description && (
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    {wallpaper.description}
                  </p>
                )}

                {/* Tags */}
                {wallpaper.tags &&
                  (() => {
                    try {
                      const tags = JSON.parse(wallpaper.tags);
                      return (
                        tags.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-6">
                            {tags.map((tag: string, index: number) => (
                              <Link
                                key={index}
                                href={`/search?tag=${encodeURIComponent(
                                  tag.trim(),
                                )}`}
                                className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full text-sm font-medium hover:bg-green-200 dark:hover:bg-green-900/50 transition-colors"
                              >
                                #{tag.trim()}
                              </Link>
                            ))}
                          </div>
                        )
                      );
                    } catch {
                      // Handle old comma-separated format
                      const tags = wallpaper.tags
                        .split(",")
                        .map((t: string) => t.trim())
                        .filter((t: string) => t.length > 0);
                      return (
                        tags.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-6">
                            {tags.map((tag: string, index: number) => (
                              <Link
                                key={index}
                                href={`/search?tag=${encodeURIComponent(tag)}`}
                                className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full text-sm font-medium hover:bg-green-200 dark:hover:bg-green-900/50 transition-colors"
                              >
                                #{tag}
                              </Link>
                            ))}
                          </div>
                        )
                      );
                    }
                  })()}

                <div className="flex items-center justify-between border-t border-b border-gray-200 dark:border-gray-700 py-4 mb-6">
                  <div className="flex space-x-6">
                    <button
                      onClick={handleLike}
                      className="flex items-center space-x-2 hover:text-red-500 transition-colors"
                    >
                      {isLiked ? (
                        <HeartSolidIcon className="w-6 h-6 text-red-500" />
                      ) : (
                        <HeartIcon className="w-6 h-6 dark:text-gray-300" />
                      )}
                      <span className="font-medium dark:text-gray-300">
                        {likes}
                      </span>
                    </button>

                    <div className="flex items-center space-x-2 text-gray-600 dark:text-gray-400">
                      <ChatBubbleLeftIcon className="w-6 h-6" />
                      <span className="font-medium">
                        {wallpaper._count.comments}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2 text-gray-600 dark:text-gray-400">
                      <ArrowDownTrayIcon className="w-6 h-6" />
                      <span className="font-medium">{wallpaper.downloads}</span>
                    </div>
                  </div>

                  <button
                    onClick={handleDownload}
                    className="bg-green-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-green-700 flex items-center space-x-2"
                  >
                    <ArrowDownTrayIcon className="w-5 h-5" />
                    <span>Download</span>
                  </button>
                </div>

                {/* Copy Alert - Toast Style */}
                {(showCopyAlert || isCopyAlertClosing) && (
                  <div
                    className="fixed bottom-8 right-8 z-50"
                    style={{
                      animation: isCopyAlertClosing
                        ? "slideOutRight 0.3s ease-in forwards"
                        : "slideInRight 0.3s ease-out forwards",
                    }}
                  >
                    <Alert className="dark:bg-gray-800 dark:border-gray-700 bg-white shadow-lg border-l-4 border-l-green-500">
                      <ClipboardCheckIcon className="h-4 w-4 text-green-600 dark:text-green-400" />
                      <AlertTitle className="dark:text-gray-100">
                        Link copied to clipboard!
                      </AlertTitle>
                    </Alert>
                  </div>
                )}

                {/* Report Alert - Toast Style */}
                {(showReportAlert || isReportAlertClosing) && (
                  <div
                    className="fixed bottom-8 right-8 z-50"
                    style={{
                      animation: isReportAlertClosing
                        ? "slideOutRight 0.3s ease-in forwards"
                        : "slideInRight 0.3s ease-out forwards",
                    }}
                  >
                    <Alert className="dark:bg-gray-800 dark:border-gray-700 bg-white shadow-lg border-l-4 border-l-red-500">
                      <ShieldHalfIcon className="h-4 w-4 text-red-700 dark:text-red-500" />
                      <AlertTitle className="dark:text-gray-100">
                        Report Submitted
                      </AlertTitle>
                      <AlertDescription className="dark:text-gray-300">
                        Thank you for submitting this report, our staff will
                        review it soon.
                      </AlertDescription>
                    </Alert>
                  </div>
                )}

                {/* Report Failed Alert - Toast Style */}
                {(showReportFailedAlert || isReportFailedAlertClosing) && (
                  <div
                    className="fixed bottom-8 right-8 z-50"
                    style={{
                      animation: isReportFailedAlertClosing
                        ? "slideOutRight 0.3s ease-in forwards"
                        : "slideInRight 0.3s ease-out forwards",
                    }}
                  >
                    <Alert className="dark:bg-gray-800 dark:border-gray-700 bg-white shadow-lg border-l-4 border-l-red-600">
                      <CircleX className="h-4 w-4 text-red-600 dark:text-red-400" />
                      <AlertTitle className="dark:text-gray-100">
                        Report Failed
                      </AlertTitle>
                      <AlertDescription className="dark:text-gray-300">
                        Failed to submit report. Please try again later.
                      </AlertDescription>
                    </Alert>
                  </div>
                )}

                {/* Share Buttons */}
                <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 py-4 mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    Share this wallpaper
                  </h3>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => {
                        const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
                          wallpaper.title,
                        )}&url=${encodeURIComponent(window.location.href)}`;
                        window.open(url, "_blank", "width=600,height=400");
                      }}
                      className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-900/30 transition-colors hover:cursor-pointer"
                      title="Share on X (Twitter)"
                    >
                      <svg
                        className="w-5 h-5"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => {
                        const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                          window.location.href,
                        )}`;
                        window.open(url, "_blank", "width=600,height=400");
                      }}
                      className="p-2 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 text-blue-600 dark:text-blue-400 transition-colors hover:cursor-pointer"
                      title="Share on Facebook"
                    >
                      <svg
                        className="w-5 h-5"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => {
                        const url = `https://reddit.com/submit?url=${encodeURIComponent(
                          window.location.href,
                        )}&title=${encodeURIComponent(wallpaper.title)}`;
                        window.open(url, "_blank", "width=600,height=400");
                      }}
                      className="p-2 rounded-lg hover:bg-orange-50 dark:hover:bg-orange-900/30 text-orange-600 dark:text-orange-400 transition-colors hover:cursor-pointer"
                      title="Share on Reddit"
                    >
                      <svg
                        className="w-5 h-5"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => {
                        const url = `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(
                          window.location.href,
                        )}&media=${encodeURIComponent(
                          wallpaper.imageUrl,
                        )}&description=${encodeURIComponent(wallpaper.title)}`;
                        window.open(url, "_blank", "width=600,height=400");
                      }}
                      className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400 transition-colors hover:cursor-pointer"
                      title="Share on Pinterest"
                    >
                      <svg
                        className="w-5 h-5"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => {
                        const url = `https://wa.me/?text=${encodeURIComponent(
                          wallpaper.title + " - " + window.location.href,
                        )}`;
                        window.open(url, "_blank");
                      }}
                      className="p-2 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/30 text-green-600 dark:text-green-400 transition-colors hover:cursor-pointer"
                      title="Share on WhatsApp"
                    >
                      <svg
                        className="w-5 h-5"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(window.location.href);
                        setShowCopyAlert(true);
                        setIsCopyAlertClosing(false);
                        setTimeout(() => {
                          setIsCopyAlertClosing(true);
                          setTimeout(() => {
                            setShowCopyAlert(false);
                            setIsCopyAlertClosing(false);
                          }, 300); // Wait for slide-out animation to complete
                        }, 2700); // Show for 2.7s before starting slide-out
                      }}
                      className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-900/30 transition-colors hover:cursor-pointer"
                      title="Copy link"
                    >
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                        />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Report Button */}
                {session && wallpaper.user.id !== session.user.id && (
                  <div className="border-b border-gray-200 dark:border-gray-700 py-4 mb-6">
                    <button
                      onClick={() => setReportModalOpen(true)}
                      className="flex items-center space-x-2 text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition-colors"
                    >
                      <FlagIcon className="w-5 h-5" />
                      <span className="font-medium">Report this wallpaper</span>
                    </button>
                  </div>
                )}

                {/* Comments Section */}
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">
                    Comments
                  </h2>

                  {session && (
                    <form onSubmit={handleCommentSubmit} className="mb-6">
                      <textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Add a comment..."
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 dark:placeholder-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:focus:ring-green-400 focus:border-transparent"
                        rows={3}
                      />
                      <div className="mt-2 flex justify-end">
                        <button
                          type="submit"
                          disabled={submittingComment || !comment.trim()}
                          className="bg-green-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50"
                        >
                          {submittingComment ? (
                            <>
                              <Spinner />
                              Posting...
                            </>
                          ) : (
                            "Post Comment"
                          )}
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-4">
                    {wallpaper.comments.map((c) => (
                      <div
                        key={c.id}
                        className="border-b border-gray-200 dark:border-gray-700 pb-4"
                      >
                        <div className="flex items-start space-x-3">
                          <Link href={`/profile/${c.user.username}`}>
                            {c.user.avatar ? (
                              <Image
                                src={c.user.avatar}
                                alt={c.user.username}
                                width={40}
                                height={40}
                                className="rounded-full"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center text-white font-semibold">
                                {c.user.username[0].toUpperCase()}
                              </div>
                            )}
                          </Link>
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-1">
                              <Link
                                href={`/profile/${c.user.username}`}
                                className="font-semibold text-gray-900 dark:text-gray-100 hover:text-green-600 dark:hover:text-green-400"
                              >
                                {c.user.name || c.user.username}
                              </Link>
                              {c.user.role && <RoleBadge role={c.user.role} />}
                              <span className="text-sm text-gray-500 dark:text-gray-400">
                                {format(new Date(c.createdAt), "MMM d, yyyy")}
                              </span>
                            </div>
                            <p className="text-gray-700 dark:text-gray-300 mb-2">
                              {c.content}
                            </p>

                            {session && (
                              <button
                                onClick={() => setReplyingTo(c.id)}
                                className="text-sm text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-300 font-medium"
                              >
                                Reply
                              </button>
                            )}

                            {/* Reply Form */}
                            {replyingTo === c.id && (
                              <div className="mt-3">
                                <textarea
                                  value={replyContent}
                                  onChange={(e) =>
                                    setReplyContent(e.target.value)
                                  }
                                  placeholder="Write a reply..."
                                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 dark:placeholder-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:focus:ring-green-400 focus:border-transparent text-sm"
                                  rows={2}
                                />
                                <div className="mt-2 flex gap-2">
                                  <button
                                    onClick={() => handleReplySubmit(c.id)}
                                    disabled={
                                      submittingComment || !replyContent.trim()
                                    }
                                    className="bg-green-600 text-white px-4 py-1 rounded text-sm font-semibold hover:bg-green-700 disabled:opacity-50"
                                  >
                                    {submittingComment ? "Posting..." : "Reply"}
                                  </button>
                                  <button
                                    onClick={() => {
                                      setReplyingTo(null);
                                      setReplyContent("");
                                    }}
                                    className="bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-4 py-1 rounded text-sm font-semibold hover:bg-gray-300 dark:hover:bg-gray-600"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Nested Replies */}
                            {c.replies && c.replies.length > 0 && (
                              <div className="mt-4 ml-8 space-y-3">
                                {c.replies.map((reply) => (
                                  <div
                                    key={reply.id}
                                    className="flex items-start space-x-3"
                                  >
                                    <Link
                                      href={`/profile/${reply.user.username}`}
                                    >
                                      {reply.user.avatar ? (
                                        <Image
                                          src={reply.user.avatar}
                                          alt={reply.user.username}
                                          width={32}
                                          height={32}
                                          className="rounded-full"
                                        />
                                      ) : (
                                        <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center text-white font-semibold text-sm">
                                          {reply.user.username[0].toUpperCase()}
                                        </div>
                                      )}
                                    </Link>
                                    <div className="flex-1">
                                      <div className="flex items-center space-x-2 mb-1">
                                        <Link
                                          href={`/profile/${reply.user.username}`}
                                          className="font-semibold text-gray-900 dark:text-gray-100 hover:text-green-600 dark:hover:text-green-400 text-sm"
                                        >
                                          {reply.user.name ||
                                            reply.user.username}
                                        </Link>
                                        {reply.user.role && (
                                          <RoleBadge role={reply.user.role} />
                                        )}
                                        <span className="text-xs text-gray-500 dark:text-gray-400">
                                          {format(
                                            new Date(reply.createdAt),
                                            "MMM d, yyyy",
                                          )}
                                        </span>
                                      </div>
                                      <p className="text-gray-700 dark:text-gray-300 text-sm">
                                        {reply.content}
                                      </p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}

                    {wallpaper.comments.length === 0 && (
                      <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                        No comments yet. Be the first to comment!
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                Details
              </h3>
              <dl className="space-y-3">
                <div>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    Resolution
                  </dt>
                  <dd className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {wallpaper.width} × {wallpaper.height}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    Category
                  </dt>
                  <dd className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {wallpaper.category}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    Views
                  </dt>
                  <dd className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {wallpaper.views}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    Uploaded
                  </dt>
                  <dd className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {format(new Date(wallpaper.createdAt), "MMM d, yyyy")}
                  </dd>
                </div>
              </dl>
            </div>

            {/* EXIF Data Section */}
            {(wallpaper.camera ||
              wallpaper.lens ||
              wallpaper.focalLength ||
              wallpaper.aperture ||
              wallpaper.shutterSpeed ||
              wallpaper.iso ||
              wallpaper.software) && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                  📸 Camera Info
                </h3>
                <dl className="space-y-3">
                  {wallpaper.camera && (
                    <div>
                      <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                        Camera
                      </dt>
                      <dd className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {wallpaper.camera}
                      </dd>
                    </div>
                  )}
                  {wallpaper.lens && (
                    <div>
                      <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                        Lens
                      </dt>
                      <dd className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {wallpaper.lens}
                      </dd>
                    </div>
                  )}
                  {wallpaper.focalLength && (
                    <div>
                      <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                        Focal Length
                      </dt>
                      <dd className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {wallpaper.focalLength}
                      </dd>
                    </div>
                  )}
                  {wallpaper.aperture && (
                    <div>
                      <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                        Aperture
                      </dt>
                      <dd className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {wallpaper.aperture}
                      </dd>
                    </div>
                  )}
                  {wallpaper.shutterSpeed && (
                    <div>
                      <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                        Shutter Speed
                      </dt>
                      <dd className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {wallpaper.shutterSpeed}
                      </dd>
                    </div>
                  )}
                  {wallpaper.iso && (
                    <div>
                      <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                        ISO
                      </dt>
                      <dd className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {wallpaper.iso}
                      </dd>
                    </div>
                  )}
                  {wallpaper.software && (
                    <div>
                      <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                        Software
                      </dt>
                      <dd className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {wallpaper.software}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            )}

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                Uploaded by
              </h3>
              <Link
                href={`/profile/${wallpaper.user.username}`}
                className="flex items-center space-x-3 hover:bg-gray-50 dark:hover:bg-gray-700 p-3 rounded-lg transition-colors"
              >
                {wallpaper.user.avatar ? (
                  <Image
                    src={wallpaper.user.avatar}
                    alt={wallpaper.user.username}
                    width={48}
                    height={48}
                    className="rounded-full"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-green-500 flex items-center justify-center text-white font-semibold text-lg">
                    {wallpaper.user.username[0].toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-gray-900 dark:text-gray-100">
                      {wallpaper.user.name || wallpaper.user.username}
                    </p>
                    {wallpaper.user.role && (
                      <RoleBadge role={wallpaper.user.role} />
                    )}
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    @{wallpaper.user.username}
                  </p>
                </div>
              </Link>
            </div>
          </div>
        </div>

        {/* Related Wallpapers */}
        {relatedWallpapers.length > 0 && (
          <div className="mt-12">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-6">
              Related Wallpapers
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedWallpapers.slice(0, 4).map((related) => (
                <WallpaperCard key={related.id} {...related} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Report Modal */}
      <Dialog open={reportModalOpen} onOpenChange={setReportModalOpen}>
        <DialogContent className="sm:max-w-md dark:bg-gray-800 dark:border-gray-700">
          <DialogHeader>
            <DialogTitle className="dark:text-gray-100">
              Report Wallpaper
            </DialogTitle>
            <DialogDescription className="dark:text-gray-400">
              Please help us understand why you&apos;re reporting this content.
              Our moderation team will review your report.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Reason for report *
              </label>
              <Select value={reportReason} onValueChange={setReportReason}>
                <SelectTrigger className="dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100">
                  <SelectValue placeholder="Select a reason" />
                </SelectTrigger>
                <SelectContent className="dark:bg-gray-700 dark:border-gray-600">
                  <SelectItem
                    value="INAPPROPRIATE"
                    className="dark:text-gray-100 dark:focus:bg-gray-600"
                  >
                    Inappropriate Content
                  </SelectItem>
                  <SelectItem
                    value="SPAM"
                    className="dark:text-gray-100 dark:focus:bg-gray-600"
                  >
                    Spam
                  </SelectItem>
                  <SelectItem
                    value="COPYRIGHT"
                    className="dark:text-gray-100 dark:focus:bg-gray-600"
                  >
                    Copyright Violation
                  </SelectItem>
                  <SelectItem
                    value="LOW_QUALITY"
                    className="dark:text-gray-100 dark:focus:bg-gray-600"
                  >
                    Low Quality
                  </SelectItem>
                  <SelectItem
                    value="OFFENSIVE"
                    className="dark:text-gray-100 dark:focus:bg-gray-600"
                  >
                    Offensive
                  </SelectItem>
                  <SelectItem
                    value="OTHER"
                    className="dark:text-gray-100 dark:focus:bg-gray-600"
                  >
                    Other
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Additional details (optional)
              </label>
              <textarea
                value={reportDescription}
                onChange={(e) => setReportDescription(e.target.value)}
                placeholder="Provide more context about your report..."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 dark:placeholder-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 dark:focus:ring-red-400 focus:border-transparent"
                rows={4}
              />
            </div>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setReportModalOpen(false)}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 font-medium"
                disabled={submittingReport}
              >
                Cancel
              </button>
              <button
                onClick={handleReportSubmit}
                disabled={submittingReport || !reportReason}
                className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submittingReport ? "Submitting..." : "Submit Report"}
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
