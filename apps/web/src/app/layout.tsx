import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Worksi — Your career, organized",
  description:
    "A calm, clear workspace for organizing your job search. Worksi is in early development.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
