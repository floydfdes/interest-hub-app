import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import StyledComponentsRegistry from "@/lib/AntdRegistry";
import Navbar from "@/components/Navbar";
import Footer from "@/app/components/Footer";
import GlobalLoader from "@/app/components/GlobalLoader";
import PageTransition from "@/app/components/PageTransition";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});


export const metadata: Metadata = {
  metadataBase: new URL("https://interest-hub-app.vercel.app"),
  applicationName: "InterestHub",
  title: {
    default: "InterestHub | Find your people. Share your world.",
    template: "%s | InterestHub",
  },
  description: "InterestHub is a social platform for discovering communities, sharing posts, saving ideas, and connecting around the interests that matter to you.",
  keywords: [
    "InterestHub",
    "interest-based social network",
    "community discovery",
    "share interests",
    "creator discovery",
    "social posts",
  ],
  authors: [{ name: "InterestHub" }],
  creator: "InterestHub",
  publisher: "InterestHub",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    shortcut: "/icon.svg",
  },
  openGraph: {
    type: "website",
    url: "https://interest-hub-app.vercel.app",
    siteName: "InterestHub",
    title: "InterestHub | Find your people. Share your world.",
    description: "Discover creators, posts, tags, and conversations built around the interests you actually care about.",
  },
  twitter: {
    card: "summary",
    title: "InterestHub | Find your people. Share your world.",
    description: "Discover creators, posts, tags, and conversations built around the interests you actually care about.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme')==='dark'?'dark':'light';document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;}catch(e){document.documentElement.dataset.theme='light';document.documentElement.style.colorScheme='light';}})();`,
          }}
        />
      </head>
      <body className={`${poppins.variable} antialiased`}>
        <StyledComponentsRegistry>
          <GlobalLoader />
          <Navbar />
          <main className="app-shell">
            <PageTransition>{children}</PageTransition>
          </main>
          <Footer />
        </StyledComponentsRegistry>
      </body>
    </html>
  );
}
