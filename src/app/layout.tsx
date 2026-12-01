import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SplitApp — Group Expense & Debt Settlement",
  description:
    "Split group expenses accurately in satang and minimize settlement transfers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
