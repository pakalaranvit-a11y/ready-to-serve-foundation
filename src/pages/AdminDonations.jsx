import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import BackHeader from "@/components/charity/BackHeader";
import AdminDonationForm from "@/components/charity/AdminDonationForm";

export default function AdminDonations() {
  const { user, isAuthenticated, isLoadingAuth } = useAuth();

  return (
    <div className="charity-site">
      <BackHeader title="Record a donation" />
      <main className="section" style={{ minHeight: "70vh" }}>
        <div className="wrap" style={{ maxWidth: 560 }}>
          {isLoadingAuth ? (
            <p style={{ color: "var(--ink-soft)" }}>Loading…</p>
          ) : isAuthenticated && user?.role === "admin" ? (
            <>
              <span className="kicker">Admin</span>
              <AdminDonationForm />
            </>
          ) : (
            <div className="card">
              <p style={{ color: "var(--ink-soft)", marginBottom: "1rem" }}>
                This page is for administrators.
              </p>
              <Link to="/" className="btn btn--primary">Back to home</Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}