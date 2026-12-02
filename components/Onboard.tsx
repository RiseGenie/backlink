import { SiteForm } from "./Actions";
export function Onboard() {
  return (
    <div className="banner">
      <div className="orb a" /><div className="orb b" /><div className="orb c" />
      <span className="pill-tag" style={{ marginBottom: 16 }}><i />Backlink intelligence</span>
      <h2>Know every link. Spot every gap. Win every opportunity.</h2>
      <p>Enter your domain to start monitoring backlinks, benchmark competitors and get a ranked list of link-building opportunities.</p>
      <SiteForm dark />
    </div>
  );
}
