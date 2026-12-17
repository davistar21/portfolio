import "./globals.css";
import React from "react";
import { Analytics } from "@vercel/analytics/react";
import { Providers } from "@/components/Providers";
import Footer from "@/components/Footer";
import { CustomToaster } from "@/components/CustomToaster";
import ThemeToggle from "@/components/ThemeToggle";
import Header from "@/components/Header";
import MainLayout from "@/components/MainLayout";
import Script from "next/script";
import { Nunito } from "next/font/google";
import type { Metadata } from "next";
import {
  SITE_URL,
  SITE_NAME,
  SITE_TITLE,
  SITE_DESCRIPTION,
  OG_IMAGE,
} from "@/lib/site";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    template: "%s | Eyitayo Obembe",
    default: SITE_TITLE,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  keywords: [
    "Eyitayo Obembe",
    "Eyitayo",
    "Software Engineer",
    "Full-stack Developer",
    "Fullstack Developer",
    "Full-stack Engineer",
    "AI Engineer",
    "Frontend Developer",
    "Backend Developer",
    "Portfolio",
    "Next.js",
    "React",
    "TypeScript",
    "Node.js",
    "Express.js",
    "Python",
    "FastAPI",
    "Supabase",
    "AWS",
  ],
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: SITE_NAME,
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Eyitayo Obembe, Software Engineer",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    creator: "@davistar21",
    images: [OG_IMAGE],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={nunito.variable}>
      <head>
        <meta
          name="google-site-verification"
          content="BOj-Y0MozoW4Rh9GLYuRmofJmLXW32SIz16D7h8DC9E"
        />
        <link rel="icon" href="/me.png" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Person",
              name: SITE_NAME,
              alternateName: "Eyitayo David Obembe",
              url: SITE_URL,
              image: `${SITE_URL}/me.png`,
              sameAs: [
                "https://github.com/davistar21",
                "https://www.linkedin.com/in/eyitayo-obembe/",
                "https://x.com/davistar21",
              ],
              jobTitle: "Software Engineer",
              description: SITE_DESCRIPTION,
              knowsAbout: [
                "Software Engineering",
                "Full-stack Development",
                "Web Development",
                "Artificial Intelligence",
                "TypeScript",
                "Next.js",
                "React",
                "Node.js",
                "Python",
              ],
            }),
          }}
        />
      </head>
      <body className="font-sans antialiased">
        <MainLayout>
          <main>{children}</main>
        </MainLayout>
        {/* <Script src="https://js.puter.com/v2/"></Script> */}
        <Analytics />
      </body>
    </html>
  );
}
