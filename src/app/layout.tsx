import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "성동구청 필수교육 수료증 수합 시스템",
  description: "성동구청 직원을 위한 필수교육 수료증 제출 및 서무 자동화 시스템",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">
        {children}
      </body>
    </html>
  );
}

