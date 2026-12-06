import type { Metadata } from "next";
import "./globals.css";

// Fonts load from Google Fonts via <link> in <head> (with preconnect),
// not @import in CSS and not next/font: next/font downloads the font files
// at build time, and this sandbox has no direct egress to Google Fonts,
// so the build fails here. <link> + display=swap keeps the same faces
// without a build-time network dependency.
const FONT_CSS_URL =
  "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap";

export const metadata: Metadata = {
  metadataBase: new URL("https://ragora-ai.vercel.app"),
  title: "Ragora - Your website's AI agent, trained on your documents",
  description:
    "Ragora turns your documents into a website chatbot. Visitors ask questions, Ragora retrieves the relevant chunks and answers with sources, in your brand colours. Free to start.",
  keywords: [
    "AI chatbot",
    "RAG chatbot",
    "website chatbot",
    "document chatbot",
    "customer support AI",
    "embeddable chatbot",
  ],
  authors: [{ name: "Ragora" }],
  creator: "Ragora",
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "https://ragora-ai.vercel.app",
    siteName: "Ragora",
    title: "Ragora - Your website's AI agent, trained on your documents",
    description:
      "Turn your documents into a website chatbot that answers with sources. Free to start.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Ragora - Your website's AI agent, trained on your documents",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Ragora - Your website's AI agent, trained on your documents",
    description:
      "Turn your documents into a website chatbot that answers with sources. Free to start.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={FONT_CSS_URL} />
      </head>
      <body>{children}</body>
    </html>
  );
}
