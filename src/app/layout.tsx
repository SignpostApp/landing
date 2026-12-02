import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next"
import Script from "next/script";
import localFont from "next/font/local";

import AttributionCapture from "./AttributionCapture";
import { THEME_INIT_SCRIPT } from "./_components/theme";
import {
  DEFAULT_OG_IMAGE,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/seo";

import "./globals.css";

const geist = localFont({
  src: "./fonts/geist-latin.woff2",
  variable: "--font-sans",
  display: "swap",
  weight: "300 800",
});

const jetbrainsMono = localFont({
  src: "./fonts/jetbrains-mono-latin.woff2",
  variable: "--font-mono",
  display: "swap",
  weight: "400 500",
});

export const viewport: Viewport = {
  colorScheme: "light dark",
};

// Google Search Console token. Set GOOGLE_SITE_VERIFICATION in the environment,
// or verify the property through the existing GA4 tag instead (no token needed).
const GSC_VERIFICATION = process.env.GOOGLE_SITE_VERIFICATION;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_TITLE} | ${SITE_NAME}`,
    template: "%s | Signpost",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: "Matrix Studios Software", url: SITE_URL }],
  creator: "Matrix Studios Software",
  publisher: "Matrix Studios Software",
  category: "education",
  keywords: [
    "learn ASL",
    "learn ASL online",
    "learn ASL for free",
    "learn sign language",
    "learn sign language online",
    "learn sign language for free",
    "learn sign language at home",
    "how to learn ASL",
    "how to learn sign language",
    "free ASL app",
    "free sign language app",
    "free ASL lessons",
    "free ASL course online",
    "ASL app",
    "ASL classes online",
    "ASL course online",
    "American Sign Language",
    "American Sign Language app",
    "American Sign Language classes",
    "ASL fingerspelling",
    "ASL fingerspelling practice",
    "ASL alphabet",
    "learn the ASL alphabet",
    "sign language learning app",
    "sign language lessons online",
    "ASL for beginners",
    "sign language for beginners",
    "ASL practice",
    "ASL practice app",
    "ASL tutor",
    "machine learning ASL tutor",
    "machine learning sign language",
    "machine learning sign language tutor",
    "machine learning sign language teacher",
    "sign language feedback",
    "real-time ASL feedback",
    "best way to learn ASL",
    "best app to learn sign language",
    "sign language classes online",
    "sign language education",
    "deaf community",
    "webcam sign language",
    "computer vision ASL",
    "Signpost",
    "Signpost ASL",
    "Signpost app",
  ],
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-48.png", sizes: "48x48", type: "image/png" },
    ],
    apple: [
      { url: "/favicon-180.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: `${SITE_TITLE} | ${SITE_NAME}`,
    description: SITE_DESCRIPTION,
    siteName: SITE_NAME,
    type: "website",
    locale: "en_US",
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_TITLE} | ${SITE_NAME}`,
    description: SITE_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE.url],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: GSC_VERIFICATION ? { google: GSC_VERIFICATION } : undefined,
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
      inLanguage: "en-US",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      legalName: "Matrix Studios Software",
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/signpost-logo.png`,
        width: 1280,
        height: 771,
      },
      description:
        "Signpost is a machine-learning-powered American Sign Language learning platform. It uses computer vision to watch your hand signs through a webcam and give real-time feedback so you can learn ASL on your own at home.",
      foundingDate: "2024",
      founders: [
        {
          "@type": "Person",
          "@id": `${SITE_URL}/#jerry-xiao`,
          name: "Jerry Xiao",
          jobTitle: "Co-Founder and CEO",
          url: "https://www.linkedin.com/in/xiaojerry/",
          sameAs: [
            "https://www.linkedin.com/in/xiaojerry/",
            "https://github.com/undeemed",
          ],
        },
        {
          "@type": "Person",
          "@id": `${SITE_URL}/#max-castagnoli`,
          name: "Max Castagnoli",
          jobTitle: "Co-Founder and CTO",
          url: "https://www.linkedin.com/in/max-castagnoli-1b18b923b/",
          sameAs: [
            "https://www.linkedin.com/in/max-castagnoli-1b18b923b/",
            "https://github.com/98ping",
          ],
        },
      ],
      sameAs: [
        "https://github.com/SignpostApp",
      ],
    },
  ],
};
const safeJsonLd = JSON.stringify(jsonLd).replace(/</g, "\\u003c");

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd }}
        />
      </head>
      <body className={`${geist.variable} ${jetbrainsMono.variable} antialiased`}>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-7DW69BDLXM"
          strategy="afterInteractive"
        />
        <Script id="ga-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-7DW69BDLXM');
          `}
        </Script>
        <AttributionCapture />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
