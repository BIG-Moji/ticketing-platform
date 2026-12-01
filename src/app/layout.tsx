import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TicketHub — Buy and sell event tickets",
  description:
    "Find events, pay with Mobile Money or card, and walk in with a QR code. Organizers can sell tickets in minutes.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
