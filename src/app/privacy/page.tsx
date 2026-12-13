import type { Metadata } from "next";
import { PrivacyContent } from "./privacy-content";
import { publicMetadata } from "../seo";

export const metadata: Metadata = publicMetadata("/privacy", "Privacy Policy | DawaiRadar Pakistan",
  "Privacy, stock information, and official pharmacy support for DawaiRadar Pakistan.");

export default function PrivacyPage() {
  return <PrivacyContent />;
}
