import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fieldshare | Farm equipment rentals",
  description: "Manage farm equipment, bookings, and field operations in one place.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
