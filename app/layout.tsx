import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import AuthGuard from "@/components/AuthGuard";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  metadataBase: new URL("https://admin.sangsakala.com"),
  title: "Sangsakala IT Admin Dashboard",
  description: "Pusat Kontrol IT, G-BT, dan Scoring Panahan Sangsakala",
  icons: {
    icon: "/icon.png",
    shortcut: "/icon.png",
    apple: "/icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="bg-slate-950 text-slate-100 min-h-screen flex print:block print:bg-white print:text-black">
        <AuthGuard>
          <div className="print:hidden">
            <Sidebar />
          </div>
          <div className="flex-1 flex flex-col min-w-0 print:block">
            <div className="print:hidden">
              <Navbar />
            </div>
            <main className="flex-1 p-6 overflow-y-auto print:p-0 print:m-0 print:overflow-visible">{children}</main>
          </div>
        </AuthGuard>
        <div className="print:hidden">
          <Toaster richColors position="top-right" theme="dark" />
        </div>
      </body>
    </html>
  );
}
