import {
  Anton,
  Bebas_Neue,
  Inter,
  Montserrat,
  Permanent_Marker,
  Unbounded,
} from "next/font/google";

// Fonts de la marca (interfície)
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

// Fonts extra per als subtítols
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

export const fontVariables = [unbounded, inter, anton, montserrat, bebas, marker]
  .map((f) => f.variable)
  .join(" ");
