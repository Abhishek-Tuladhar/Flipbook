
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const theSeasons = localFont({
  src: [
    {
      path: "../fonts/The Seasons Light.woff2",
      weight: "300",
      style: "normal",
    },
    {
      path: "../fonts/The Seasons Light Italic.woff2",
      weight: "300",
      style: "italic",
    },
    {
      path: "../fonts/The Seasons Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../fonts/The Seasons Italic.woff2",
      weight: "400",
      style: "italic",
    },
    {
      path: "../fonts/The Seasons Bold.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "../fonts/The Seasons Bold Italic.woff2",
      weight: "700",
      style: "italic",
    },
  ],
  variable: "--font-the-seasons",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Flipbook Platform",
  description: "Create and publish beautiful digital magazines.",
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`
        ${geistSans.variable}
        ${geistMono.variable}
        ${theSeasons.variable}
        h-full antialiased
      `}
    >
      <body className="min-h-full flex flex-col">
        {children}
      </body>
    </html>
  );
}
