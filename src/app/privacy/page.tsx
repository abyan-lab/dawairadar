import type { Metadata } from "next";
import { PrivacyContent } from "./privacy-content";

export const metadata: Metadata = {
  title: "Privacy Policy | DawaiRadar Peshawar",
  description: "Privacy information for DawaiRadar, Peshawar's pharmacy stock and DRAP price directory.",
};

export default function PrivacyPage() {
  return <PrivacyContent />;
}
