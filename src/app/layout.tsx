import type { Metadata, Viewport } from "next"
import { assetPath } from "@/lib/paths"
import "./globals.css"

const themeScript = `(function(){try{var t=localStorage.getItem('t1t-theme');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',t==='dark'?'#000000':'#ffffff')}catch(e){}})();`

export const metadata: Metadata = {
  title: "T1T MUSIC",
  description: "T1T MUSIC von Thomas Malyska, Deggendorf.",
  applicationName: "T1T MUSIC",
  manifest: assetPath("/manifest.webmanifest"),
  appleWebApp: {
    capable: true,
    title: "T1T MUSIC",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: assetPath("/icons/icon-192.png"), sizes: "192x192", type: "image/png" },
      { url: assetPath("/icons/icon-512.png"), sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: assetPath("/icons/apple-touch-icon.png"), sizes: "180x180" }],
  },
  formatDetection: { telephone: false, email: false, address: false },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#000000",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
