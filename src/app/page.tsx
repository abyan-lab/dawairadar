import { JsonLd } from "./json-ld";
import { RadarHome } from "./radar-home";
import { websiteSchema } from "./seo";

export default function Home() {
  return <><JsonLd data={websiteSchema} /><RadarHome /></>;
}
