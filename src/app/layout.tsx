import type { Metadata } from "next";
import { Cinzel, Montserrat } from "next/font/google";
import "./globals.css";

const cinzel = Cinzel({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});

const montserrat = Montserrat({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Artisean",
  description:
    "Descubra a elegância das pérolas e o brilho de peças feitas à mão. Joias artesanais com amor e exclusividade.",
  icons: {
    icon: "/assets/star-icon.png",
  },
  openGraph: {
    title: "Artisean",
    description: "Descubra a elegância das pérolas e o brilho de peças feitas à mão.",
    type: "website",
    locale: "pt_BR",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-br">
      <body className={`${cinzel.variable} ${montserrat.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
