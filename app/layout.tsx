import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import AuthGuard from "@/components/AuthGuard";
import { SidebarProvider } from "@/components/SidebarContext";
import { Toaster } from "sonner";
import { ChunkErrorListener } from "@/components/ChunkErrorListener";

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
        <SidebarProvider>
          <AuthGuard>
            <div className="print:hidden">
              <Sidebar />
            </div>
            <div className="flex-1 flex flex-col min-w-0 print:block">
              <div className="print:hidden">
                <Navbar />
              </div>
              <main className="flex-1 p-3.5 sm:p-5 md:p-6 overflow-y-auto max-w-full print:p-0 print:m-0 print:overflow-visible">
                {children}
              </main>
            </div>
          </AuthGuard>
        </SidebarProvider>
        <div className="print:hidden">
          <Toaster richColors position="top-right" theme="dark" />
          <ChunkErrorListener />
        </div>
      </body>
    </html>
  );
}
