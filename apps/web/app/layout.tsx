import type { Metadata } from "next";
import { ErrorMonitor } from "@/components/monitoring/error-monitor";

import "./globals.css";

export const metadata: Metadata = {
  title: "Photogenic",
  description: "出行地点出片方案推荐 Web 应用",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>
        <ErrorMonitor />
        {children}
      </body>
    </html>
  );
}
