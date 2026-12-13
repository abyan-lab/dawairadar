import type { Metadata } from "next";
import { PrivacyContent } from "./privacy-content";

export const metadata: Metadata = {
  title: "Privacy Policy | DawaiRadar Pakistan",
  description: "Privacy, service terms, and official founder and pharmacy support for DawaiRadar Pakistan.",
};

export default function PrivacyPage() {
  return <PrivacyContent />;
}
