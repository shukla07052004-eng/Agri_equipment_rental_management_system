import { sendWhatsAppMessage } from "./sendWhatsapp";

export async function notifyBookingConfirmed(data: {
  phone: string;
  farmerName: string;
  equipmentName: string;
  bookingDate: string;
  amount: number;
  bookingId: string;
}) {
  return sendWhatsAppMessage(
    data.phone,
    `Namaste ${data.farmerName}, aapki ${data.equipmentName} booking confirm ho gayi hai. Tareekh: ${data.bookingDate}. Kiraya: ₹${data.amount}. Booking ID: ${data.bookingId}. Dhanyavaad, Dharti Agri Rentals.`,
  );
}

export async function notifyBookingRejected(data: {
  phone: string;
  farmerName: string;
  equipmentName: string;
  bookingDate: string;
  bookingId: string;
}) {
  return sendWhatsAppMessage(
    data.phone,
    `Namaste ${data.farmerName}, ${data.equipmentName} ke liye ${data.bookingDate} ki booking sweekar nahi ho saki. Booking ID: ${data.bookingId}. Jankari ke liye Dharti Agri Rentals se sampark karein.`,
  );
}
