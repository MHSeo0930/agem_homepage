import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Providers from "@/components/Providers";

export const metadata: Metadata = {
  title: "Min Ho Seo | Nanoconvergence Engineering, PKNU",
  description:
    "AI & Green Energy Material Lab., Pukyong National University. An experiment-driven group that integrates catalyst " +
    "synthesis and electrochemical testing with DFT and machine learning, developing " +
    "electrocatalysts and electrodes for fuel cells, water electrolysis, and metal-air batteries, " +
    "and contributing computation and AI expertise to collaborative studies.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="antialiased">
        <Providers>
          <Header />
          <main className="min-h-screen bg-[#f8f9fa]">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}




