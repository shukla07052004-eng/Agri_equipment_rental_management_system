import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";

export async function POST() {
  const user = await getSession();
  if (!user || user.role === "farmer")
    return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  const result = await query(`WITH due AS (
    SELECT b.id,b.farmer_id,f.user_id,COALESCE(u.full_name,f.farm_name) farmer_name,b.booking_no,
      b.total_amount-COALESCE(p.paid,0) balance
    FROM bookings b JOIN farmers f ON f.id=b.farmer_id LEFT JOIN users u ON u.id=f.user_id
    LEFT JOIN (SELECT booking_id,SUM(amount) paid FROM payments GROUP BY booking_id) p ON p.booking_id=b.id
    WHERE b.status='completed' AND b.end_date<CURRENT_DATE AND b.total_amount>COALESCE(p.paid,0)
      AND (b.reminder_sent_at IS NULL OR b.reminder_sent_at<NOW()-INTERVAL '7 days')
  ), added AS (
    INSERT INTO notifications (user_id,farmer_id,title,message,kind)
    SELECT user_id,farmer_id,'Outstanding payment reminder '||booking_no,
      'Namaste '||farmer_name||', Dharti Agri Rentals ke '||booking_no||' bill ka ₹'||ROUND(balance)::text||' balance baaki hai. Fasl bikne par cash ya UPI se jama karein. Dhanyavaad.','bill' FROM due
    RETURNING farmer_id
  )
  UPDATE bookings b SET reminder_sent_at=NOW() FROM due WHERE b.id=due.id RETURNING b.id`);
  return NextResponse.json({ reminders: result.rowCount ?? 0 });
}
