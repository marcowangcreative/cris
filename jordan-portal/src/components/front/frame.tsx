import { Bodoni_Moda, Hanken_Grotesk } from "next/font/google";
import type { ReactNode } from "react";

const display = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: "normal",
  variable: "--font-bodoni",
});

const sans = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-hanken",
});

export function FrontFrame({ children }: { children: ReactNode }) {
  return <div className={`front ${display.variable} ${sans.variable}`}>{children}</div>;
}
