-- CreateIndex
CREATE INDEX "admin_revenue_bookingId_idx" ON "admin_revenue"("bookingId");

-- AddForeignKey
ALTER TABLE "admin_revenue" ADD CONSTRAINT "admin_revenue_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
