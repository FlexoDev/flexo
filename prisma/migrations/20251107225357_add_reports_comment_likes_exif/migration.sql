-- AlterTable
ALTER TABLE "Wallpaper" ADD COLUMN "aperture" TEXT;
ALTER TABLE "Wallpaper" ADD COLUMN "camera" TEXT;
ALTER TABLE "Wallpaper" ADD COLUMN "dateTaken" DATETIME;
ALTER TABLE "Wallpaper" ADD COLUMN "focalLength" TEXT;
ALTER TABLE "Wallpaper" ADD COLUMN "imageHash" TEXT;
ALTER TABLE "Wallpaper" ADD COLUMN "iso" TEXT;
ALTER TABLE "Wallpaper" ADD COLUMN "lens" TEXT;
ALTER TABLE "Wallpaper" ADD COLUMN "shutterSpeed" TEXT;
ALTER TABLE "Wallpaper" ADD COLUMN "software" TEXT;

-- CreateTable
CREATE TABLE "CommentLike" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT NOT NULL,
    "commentId" TEXT NOT NULL,
    CONSTRAINT "CommentLike_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CommentLike_commentId_fkey" FOREIGN KEY ("commentId") REFERENCES "Comment" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Report" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reason" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "resolvedAt" DATETIME,
    "userId" TEXT NOT NULL,
    "wallpaperId" TEXT NOT NULL,
    "adminNotes" TEXT,
    "resolvedBy" TEXT,
    CONSTRAINT "Report_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Report_wallpaperId_fkey" FOREIGN KEY ("wallpaperId") REFERENCES "Wallpaper" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "CommentLike_userId_commentId_key" ON "CommentLike"("userId", "commentId");
