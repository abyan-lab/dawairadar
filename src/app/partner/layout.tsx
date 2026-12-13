import type { Metadata } from "next";
import type { ReactNode } from "react";
import { publicMetadata } from "../seo";

export const metadata: Metadata = publicMetadata("/partner", "Pharmacy Partner Portal | DawaiRadar Peshawar",
  "Register your Peshawar pharmacy or sign in to manage published medicine availability on DawaiRadar.");

export default function PartnerLayout({ children }: { children: ReactNode }) {
  return children;
}
