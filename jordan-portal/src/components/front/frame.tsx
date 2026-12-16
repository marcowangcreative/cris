import { Instrument_Serif, Work_Sans } from "next/font/google";
import type { ReactNode } from "react";

const display = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
});

const sans = Work_Sans({
  subsets: ["latin"],
  weight: ["300", "400"],
  variable: "--font-work",
});

export function FrontFrame({ children }: { children: ReactNode }) {
  return <div className={`front ${display.variable} ${sans.variable}`}>{children}</div>;
}
