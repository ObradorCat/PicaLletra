import {
  Anton,
  Bebas_Neue,
  DM_Serif_Display,
  Fredoka,
  Instrument_Sans,
  Inter,
  Montserrat,
  Permanent_Marker,
  Shrikhand,
  Unbounded,
} from "next/font/google";

// Fonts de la marca (interfície)
export const shrikhand = Shrikhand({
  subsets: ["latin", "latin-ext"],
  weight: "400",
  variable: "--font-shrikhand",
});

export const instrument = Instrument_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument",
});

// Fonts extra per als subtítols
export const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["400", "600", "800"],
  variable: "--font-unbounded",
});

export const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "700", "900"],
  variable: "--font-inter",
});

export const anton = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-anton",
});

export const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["600", "800"],
  variable: "--font-montserrat",
});

export const bebas = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-bebas",
});

export const marker = Permanent_Marker({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-marker",
});

export const serif = DM_Serif_Display({
  subsets: ["latin", "latin-ext"],
  weight: "400",
  variable: "--font-serif-display",
});

export const rounded = Fredoka({
  subsets: ["latin", "latin-ext"],
  weight: ["700"],
  variable: "--font-rounded",
});

export const fontVariables = [shrikhand, instrument, unbounded, inter, anton, montserrat, bebas, marker, serif, rounded]
  .map((f) => f.variable)
  .join(" ");
