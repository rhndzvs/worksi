import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/features/auth/components/auth-provider";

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
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
