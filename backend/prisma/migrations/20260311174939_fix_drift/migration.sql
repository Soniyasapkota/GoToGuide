-- fix drift: add place_recommendations, user_badges, remove buddy_requests columns

CREATE TABLE IF NOT EXISTS "place_recommendations" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "address" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "rating" INTEGER NOT NULL,
    "review" TEXT,
    "images" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "priceRange" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "place_recommendations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "user_badges" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "badgeType" TEXT NOT NULL,
    "earnedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "user_badges_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "buddy_requests" DROP COLUMN IF EXISTS "destination";
ALTER TABLE "buddy_requests" DROP COLUMN IF EXISTS "endDate";
ALTER TABLE "buddy_requests" DROP COLUMN IF EXISTS "startDate";

CREATE INDEX IF NOT EXISTS "place_recommendations_location_idx" ON "place_recommendations"("location");
CREATE INDEX IF NOT EXISTS "place_recommendations_type_idx" ON "place_recommendations"("type");
CREATE INDEX IF NOT EXISTS "place_recommendations_userId_idx" ON "place_recommendations"("userId");

CREATE INDEX IF NOT EXISTS "user_badges_userId_idx" ON "user_badges"("userId");

ALTER TABLE "place_recommendations" ADD CONSTRAINT "place_recommendations_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "user_badges" ADD CONSTRAINT "user_badges_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
