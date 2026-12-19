import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import { ToastProvider } from "@/components/ui/Toast";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "UIU EEE QBank",
  description: "Past question papers and timed exams for the EEE Department, United International University.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-white text-ink antialiased`}>
        <ToastProvider>
          <Header />
          <main className="mx-auto w-full max-w-6xl px-4 pb-24">{children}</main>
        </ToastProvider>
      </body>
    </html>
  );
}
