import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Link from "next/link";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Ledger — Personal Finance",
  description: "Upload bank statements, AI categorizes everything.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <div className="min-h-screen flex flex-col">
          <Nav />
          <main className="flex-1">{children}</main>
        </div>
      </body>
    </html>
  );
}

function Nav() {
  return (
    <nav className="border-b border-border bg-card px-6 py-3 flex items-center gap-6">
      <Link href="/" className="font-bold text-lg tracking-tight">
        Ledger
      </Link>
      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <Link
          href="/"
          className="hover:text-foreground transition-colors"
        >
          Upload
        </Link>
        <Link
          href="/dashboard"
          className="hover:text-foreground transition-colors"
        >
          Dashboard
        </Link>
        <Link
          href="/review"
          className="hover:text-foreground transition-colors"
        >
          Review
        </Link>
      </div>
    </nav>
  );
}
