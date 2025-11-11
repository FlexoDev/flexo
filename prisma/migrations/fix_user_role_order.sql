-- Drop and recreate the UserRole enum in the correct order

-- Remove the default first
ALTER TABLE "User" ALTER COLUMN "role" DROP DEFAULT;

-- Change column to text temporarily
ALTER TABLE "User" ALTER COLUMN "role" TYPE TEXT;

-- Drop the old enum with cascade
DROP TYPE "UserRole" CASCADE;

-- Create the new enum with correct order: OWNER, SENIOR_DEVELOPER, DEVELOPER, ADMIN, CERTIFIED_ARTIST, ARTIST, PLUS, NORMAL
CREATE TYPE "UserRole" AS ENUM ('OWNER', 'SENIOR_DEVELOPER', 'DEVELOPER', 'ADMIN', 'CERTIFIED_ARTIST', 'ARTIST', 'PLUS', 'NORMAL');

-- Convert the column back to the enum type
ALTER TABLE "User" ALTER COLUMN "role" TYPE "UserRole" USING "role"::"UserRole";

-- Add back the default
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'NORMAL'::"UserRole";
