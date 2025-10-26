import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SimpleRPG · Dungeon",
  description: "A minimalist dark dungeon on-chain RPG",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
