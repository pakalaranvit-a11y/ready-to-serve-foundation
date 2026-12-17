import React from "react";
import { openDonate } from "@/lib/openDonate";
import { CONFIG } from "@/lib/charityConfig";

// App Store Guideline 3.2.2(iv): no donation is collected inside the app.
// The only donation surface is a link that opens the website in the system browser.
export default function NativeDonateHandoff() {
  return (
    <section className="section donate" id="donate">
      <div className="wrap">
        <div className="card" style={{ maxWidth: 560, marginInline: "auto", textAlign: "center" }}>
          <h2 className="card__title">Donate on our website</h2>
          <p className="hint" style={{ fontSize: "1rem", marginBottom: ".6rem" }}>
            This app does not collect donations. Tap below to open our donation page in your
            browser, where you can give securely.
          </p>
          <p className="hint" style={{ marginBottom: "1.2rem" }}>
            {CONFIG.orgName} · Reg. No. {CONFIG.societyRegNo} · PAN {CONFIG.pan}
          </p>
          <button type="button" className="btn btn--primary btn--lg btn--block" onClick={openDonate}>
            Open donation page <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </section>
  );
}