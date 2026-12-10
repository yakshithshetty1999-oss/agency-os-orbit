import startupLogo from "@/assets/or-e-startup-logo.png.asset.json";
import { AuthLighting } from "./OrEAuthVisuals";

/** Visual-only startup splash shown while the existing session check runs. */
export function OrEStartupScreen() {
  return (
    <div role="status" aria-live="polite" className="auth-scene ore-startup">
      <AuthLighting />
      <div className="ore-startup-lockup">
        <img src={startupLogo.url} alt="OR-E" width={912} height={224} className="ore-startup-logo" draggable={false} />
        <p className="ore-startup-tagline">The Marketing Operating System</p>
        <div className="ore-startup-track" aria-hidden="true"><span className="ore-startup-runner" /></div>
        <span className="sr-only">Validating your session…</span>
      </div>
    </div>
  );
}
