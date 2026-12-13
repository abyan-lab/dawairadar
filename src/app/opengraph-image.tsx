import { ImageResponse } from "next/og";
import { DawaiRadarLogo } from "./dawairadar-logo";

export const alt = "DawaiRadar · Peshawar Pharmacy Stock";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function SocialImage() {
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", flexDirection: "column", justifyContent: "center", padding: 70, background: "#F8FAFC", color: "#0F172A", border: "18px solid #047857" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 46, fontWeight: 800 }}><DawaiRadarLogo size={70} />DawaiRadar</div>
      <div style={{ display: "flex", marginTop: 36, fontSize: 80, fontWeight: 800, letterSpacing: -4 }}>Peshawar Pharmacy Stock</div>
      <div style={{ display: "flex", marginTop: 18, fontSize: 32, color: "#047857" }}>Find medicines and compare DRAP prices</div>
    </div>,
    size,
  );
}
