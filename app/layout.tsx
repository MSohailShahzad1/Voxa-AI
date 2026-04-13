import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import ErrorSuppressor from "./components/ErrorSuppressor";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "PersonaFlow AI - Custom AI Conversation Studio",
  description:
    "Create custom AI personas and practice conversations with real-time emotion detection and voice interaction.",
  keywords:
    "AI conversation, voice AI, emotion detection, custom personas, interview practice",
  authors: [{ name: "Your Name" }],
  openGraph: {
    title: "PersonaFlow AI - Custom AI Conversation Studio",
    description:
      "Create custom AI personas and practice conversations with real-time emotion detection.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <ErrorSuppressor />
        {children}
      </body>
    </html>
  );
}
