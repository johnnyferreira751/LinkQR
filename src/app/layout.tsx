import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-fraunces",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "Rota Curta · Encurtador de Links & QR Code",
  description: "Cria links curtos, gera QR Codes prontos a partilhar e acompanha os cliques.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt" className={`${fraunces.variable} ${jakarta.variable}`}>
      <body className="font-sans antialiased bg-[#f6f3ee] text-[#1c1917]">
        {children}
      </body>
    </html>
  );
}