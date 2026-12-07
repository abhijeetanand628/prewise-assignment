import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Prewise Flow | Request Management & Approval System",
  description:
    "Full-stack request lifecycle management and approval workflow system with backend-enforced role-based permissions.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
