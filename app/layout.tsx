import type { Metadata } from "next";
import {
  Big_Shoulders,
  Instrument_Serif,
  Manrope,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { LenisProvider } from "@/components/LenisProvider";

const shoulders = Big_Shoulders({
  variable: "--font-shoulders",
  subsets: ["latin"],
  weight: ["500", "700", "900"],
});

const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: "400",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const monoUtility = JetBrains_Mono({
  variable: "--font-mono-utility",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "K.M.U Fitness — Train With Intent",
  description:
    "K.M.U Fitness is a strength and conditioning gym built for people who train on purpose. No colour, no gimmicks — just the work.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body
        className={`${shoulders.variable} ${instrument.variable} ${manrope.variable} ${monoUtility.variable} antialiased bg-ink text-paper`}
      >
        <LenisProvider>{children}</LenisProvider>
      </body>
    </html>
  );
}
