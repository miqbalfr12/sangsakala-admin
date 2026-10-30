import type { Metadata } from "next";
import "./globals.css";
import AdminShell from "@/components/AdminShell";
import { SidebarProvider } from "@/components/SidebarContext";
import { Toaster } from "sonner";
import { ChunkErrorListener } from "@/components/ChunkErrorListener";
import { PwaRegister } from "@/components/PwaRegister";

export const metadata: Metadata = {
  metadataBase: new URL("https://admin.sangsakala.com"),
  title: "Sangsakala IT Admin Dashboard",
  description: "Pusat Kontrol IT, G-BT, dan Scoring Panahan Sangsakala",
  icons: {
    icon: "/icons/icon-192x192.png",
    shortcut: "/icons/icon-192x192.png",
    apple: "/icons/apple-touch-icon.png",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Sangsakala Admin",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="icon" href="/icons/icon-192x192.png" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#020617" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Sangsakala Admin" />
      </head>
      <body className="bg-slate-950 text-slate-100 min-h-screen flex print:block print:bg-white print:text-black">
        <SidebarProvider>
          <AdminShell>{children}</AdminShell>
        </SidebarProvider>
        <div className="print:hidden">
          <Toaster richColors position="top-right" theme="dark" />
          <ChunkErrorListener />
          <PwaRegister />
        </div>
      </body>
    </html>
  );
}
