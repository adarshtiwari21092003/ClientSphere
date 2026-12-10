import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClientSphere | CRM & Sales Workspace",
  description: "Manage customers, companies, sales opportunities and tasks with ClientSphere.",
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
