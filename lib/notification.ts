import { getDemoWhatsAppNumber, sendWhatsAppMessage } from "./sendWhatsapp";

type BookingDetails = {
  bookingId: string;
  farmerName: string;
  equipmentName: string;
  bookingDate: string;
  amount: number;
};

// Call after a successful database commit. Delivery failures must not undo saved changes.
export async function notifyDemoUpdate(message: string) {
  try {
    await sendWhatsAppMessage(getDemoWhatsAppNumber(), message);
    return { adminWhatsAppSent: true as const };
  } catch (error) {
    const whatsappError = error instanceof Error ? error.message : "WhatsApp send failed.";
    console.error("WhatsApp update failed:", whatsappError);
    return { adminWhatsAppSent: false as const, whatsappError };
  }
}

export function notifyBookingConfirmed(data: BookingDetails) {
  return sendWhatsAppMessage(
    getDemoWhatsAppNumber(),
    `Namaste ${data.farmerName}, your Dharti booking is confirmed.\nEquipment: ${data.equipmentName}\nDate: ${data.bookingDate}\nAmount: ₹${data.amount}\nBooking ID: ${data.bookingId}`,
  );
}

export function notifyBookingRejected(data: Omit<BookingDetails, "amount">) {
  return sendWhatsAppMessage(
    getDemoWhatsAppNumber(),
    `Namaste ${data.farmerName}, your Dharti booking could not be approved.\nEquipment: ${data.equipmentName}\nDate: ${data.bookingDate}\nBooking ID: ${data.bookingId}\nPlease contact the rental office for help.`,
  );
}

export function notifyAdminNewBookings(bookings: BookingDetails[]) {
  if (!bookings.length) return;
  const summary = bookings.map((booking) =>
    `${booking.bookingId}: ${booking.farmerName}, ${booking.equipmentName}, ${booking.bookingDate}, ₹${booking.amount}`,
  ).join("\n");
  return sendWhatsAppMessage(
    getDemoWhatsAppNumber(),
    `New Dharti booking requests (${bookings.length}).\n${summary}`,
  );
}
