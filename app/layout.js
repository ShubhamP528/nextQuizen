import { Bricolage_Grotesque, Public_Sans } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/context/ToastContext";
import ToastContainer from "@/components/Toast";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

const body = Public_Sans({
  subsets: ["latin"],
  variable: "--font-public-sans",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Quizen: online test maker for schools, colleges and companies",
    template: "%s | Quizen",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  category: "education",
  keywords: [
    "online test maker",
    "online exam software",
    "online test platform",
    "quiz maker for teachers",
    "employee assessment software",
    "appraisal assessment",
    "online examination system",
    "AI quiz generator",
  ],
  icons: { icon: "/favicon.ico", apple: "/apple-touch-icon.png" },
  manifest: "/manifest.json",
  // Default for every page; private areas override with noindex
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_IN",
    title: "Quizen: online tests for schools, colleges and companies",
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "Quizen: online tests for schools, colleges and companies",
    description: SITE_DESCRIPTION,
  },
  formatDetection: { telephone: false, email: false, address: false },
  verification: { google: "O_BeLwxunVFjA1uye-MKxrm17jdaPrBv-Ew6RqkLVPU" },
};

export const viewport = {
  themeColor: "#16223f",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="min-h-dvh">
        <ToastProvider>
          {children}
          <ToastContainer />
        </ToastProvider>
      </body>
    </html>
  );
}
