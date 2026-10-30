import type { Metadata } from "next";
import "./globals.css";
import AdminShell from "@/components/AdminShell";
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
          <AdminShell>{children}</AdminShell>
        </SidebarProvider>
        <div className="print:hidden">
          <Toaster richColors position="top-right" theme="dark" />
          <ChunkErrorListener />
        </div>
      </body>
    </html>
  );
}
