import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import ErrorSuppressor from "./components/ErrorSuppressor";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Voxa AI - Voice Interview Coach",
  description:
    "Improve your communication skills with AI-powered voice interviews",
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
