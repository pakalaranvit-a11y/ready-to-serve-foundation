import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { money } from "@/lib/donationMoney";

const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const selectStyle = {
  width: "100%",
  border: "1.5px solid var(--line)",
  borderRadius: 12,
  padding: ".7em .9em",
  fontFamily: "inherit",
  fontSize: ".95rem",
  background: "#fff",
  marginBottom: ".6rem",
};

const labelStyle = { fontSize: ".85rem", fontWeight: 600, color: "var(--ink-soft)" };

export default function AdminDonationForm() {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [receivedOn, setReceivedOn] = useState(todayLocal());
  const [frequency, setFrequency] = useState("one_time");
  const [message, setMessage] = useState("");
  const [anon, setAnon] = useState(false);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);

  const valid = Number(amount) >= 1 && Boolean(receivedOn) && (anon || name.trim().length > 0);

  const submit = async (e) => {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    const label = anon ? "Anonymous" : name.trim();
    try {
      const donation = await base44.entities.Donation.create({
        donor_name: label,
        amount: Number(amount),
        currency,
        received_on: receivedOn,
        frequency,
        message: message.trim(),
        is_anonymous: anon,
      });

      if (reference.trim()) {
        try {
          await base44.entities.DonationReceipt.create({
            donation_id: donation.id,
            provider: "paypal",
            transaction_id: reference.trim(),
            amount: Number(amount),
            currency,
            received_on: receivedOn,
          });
        } catch {
          toast({
            title: "Donation saved, reference not stored",
            description: "The donation is on the wall, but the payment reference was not saved.",
            variant: "destructive",
          });
        }
      }

      toast({ title: "Donation recorded", description: `${label} · ${money(Number(amount), currency)}` });
      setName("");
      setAmount("");
      setMessage("");
      setReference("");
      setAnon(false);
      setReceivedOn(todayLocal());
    } catch {
      toast({ title: "Could not record the donation", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card" onSubmit={submit}>
      <h2 className="card__title">Record a donation</h2>
      <p style={{ color: "var(--ink-soft)", fontSize: ".9rem", marginBottom: "1rem" }}>
        Use this for money received outside the app. The amount, currency and date you pick are what the donor wall
        shows.
      </p>

      <label className="field">
        <input
          type="text"
          placeholder="Donor name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          disabled={anon}
        />
      </label>

      <div className="recog__row">
        <input type="checkbox" id="admin-anon" checked={anon} onChange={(e) => setAnon(e.target.checked)} />
        <label htmlFor="admin-anon">Show as Anonymous (the name is not stored)</label>
      </div>

      <label className="field">
        <input
          type="number"
          placeholder="Amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          min="1"
          step="0.01"
          inputMode="decimal"
        />
      </label>

      <label className="field">
        <span style={labelStyle}>Currency</span>
        <select value={currency} onChange={(e) => setCurrency(e.target.value)} style={selectStyle}>
          <option value="INR">Indian rupees (₹)</option>
          <option value="USD">US dollars ($)</option>
        </select>
      </label>

      <label className="field">
        <span style={labelStyle}>Received on</span>
        <input type="date" value={receivedOn} onChange={(e) => setReceivedOn(e.target.value)} />
      </label>

      <label className="field">
        <span style={labelStyle}>Giving type</span>
        <select value={frequency} onChange={(e) => setFrequency(e.target.value)} style={selectStyle}>
          <option value="one_time">One-time gift</option>
          <option value="monthly">Monthly giver</option>
        </select>
      </label>

      <label className="field">
        <textarea
          rows={2}
          placeholder="Message for the elders (optional)"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={200}
        />
      </label>

      <label className="field">
        <span style={labelStyle}>PayPal transaction ID (optional, admin-only)</span>
        <input
          type="text"
          placeholder="e.g. 35R34613SE777361B"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          maxLength={64}
        />
      </label>

      <button type="submit" className="btn btn--primary btn--block" disabled={!valid || busy}>
        {busy ? "Saving…" : `Record ${amount ? money(Number(amount), currency) : "donation"}`}
      </button>
      <p className="hint">Payment references are stored in an admin-only record and never appear on the site.</p>
    </form>
  );
}