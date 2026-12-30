import React, { useEffect } from "react";
import { DONATE_URL, openDonate } from "@/lib/openDonate";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { CONFIG } from "@/lib/charityConfig";
import { money, splitTotals, shownDate } from "@/lib/donationMoney";

export default function DonorWall() {
  const queryClient = useQueryClient();
  const { data: donations = [], isLoading } = useQuery({
    queryKey: ["donations"],
    queryFn: async () => {
      const list = await base44.entities.Donation.list("-created_date", 50);
      return list || [];
    },
  });

  useEffect(() => {
    const unsub = base44.entities.Donation.subscribe(() => {
      queryClient.invalidateQueries({ queryKey: ["donations"] });
    });
    return () => {
      if (typeof unsub === "function") unsub();
    };
  }, [queryClient]);

  const totals = splitTotals(donations);

  return (
    <section className="section" id="donors" style={{ background: "var(--cream-2)" }}>
      <div className="wrap">
        <div className="section__head" data-reveal="">
          <span className="kicker">Faces of kindness</span>
          <h2>Our donor wall</h2>
          <p className="section__sub">
            Every name here is a meal served, a medicine bought, a birthday celebrated. Thank you for standing with our elders since {CONFIG.foundedYear}.
          </p>
        </div>

        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", marginBottom: "1.6rem" }}>
          <div className="impact-card" style={{ flex: "1 1 220px" }} data-reveal="">
            <div className="impact-card__amt">{money(totals.INR, "INR")}</div>
            <div className="impact-card__lbl">Raised on this wall</div>
          </div>
          {totals.USD > 0 && (
            <div className="impact-card" style={{ flex: "1 1 220px" }} data-reveal="">
              <div className="impact-card__amt">{money(totals.USD, "USD")}</div>
              <div className="impact-card__lbl">Raised in US dollars</div>
            </div>
          )}
          <div className="impact-card" style={{ flex: "1 1 220px" }} data-reveal="">
            <div className="impact-card__amt">{donations.length}</div>
            <div className="impact-card__lbl">Generous donors</div>
          </div>
        </div>

        {isLoading ? (
          <p style={{ color: "var(--ink-soft)" }}>Loading donors…</p>
        ) : donations.length === 0 ? (
          <div className="donorwall-empty" data-reveal="">
            <p>Be the first name on our donor wall — donate above and add your name to be recognised. 🙏</p>
            <a href={DONATE_URL} onClick={openDonate} className="btn btn--primary btn--sm">Donate now</a>
          </div>
        ) : (
          <div className="stories__grid">
            {donations.map((d) => (
              <figure className="story" key={d.id} data-reveal="">
                <div style={{ padding: "1.2rem 1.1rem" }}>
                  <div style={{ fontFamily: "var(--font-head)", fontWeight: 700, fontSize: "1.1rem", color: "var(--green-700)" }}>
                    {d.donor_name}
                  </div>
                  <div style={{ fontFamily: "var(--font-head)", fontSize: "1.6rem", fontWeight: 700, color: "var(--green-600)", margin: ".3rem 0" }}>
                    {money(d.amount, d.currency)}
                  </div>
                  <div style={{ fontSize: ".78rem", fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--ink-soft)" }}>
                    {d.frequency === "monthly" ? "Monthly giver" : "One-time gift"}
                  </div>
                  {d.message && (
                    <p style={{ fontSize: ".9rem", color: "var(--ink-soft)", marginTop: ".6rem", fontStyle: "italic" }}>
                      “{d.message}”
                    </p>
                  )}
                  <div style={{ fontSize: ".75rem", color: "var(--ink-soft)", marginTop: ".6rem" }}>
                    {shownDate(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </div>
                </div>
              </figure>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}