import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/features/auth/contexts/auth-context";
import { QueryProvider } from "@/lib/query-provider";

const figtree = Figtree({
  variable: "--font-figtree",
  weight: ["400", "600", "700", "800"],
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Intercurso IFRN",
  description: "Acompanhe jogos, tabelas e resultados do Intercurso do IFRN.",
};

export default function RootLayout({
                                     children,
                                   }: Readonly<{
  children: React.ReactNode;
}>) {
  return (
      <html
          lang="pt-BR"
          className={`${figtree.variable} h-full antialiased`}
      >
      <body className="min-h-full flex flex-col"><QueryProvider><AuthProvider>{children}</AuthProvider></QueryProvider></body>
      </html>
  );
}