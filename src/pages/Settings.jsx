import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import BackHeader from "@/components/charity/BackHeader";
import { CONFIG } from "@/lib/charityConfig";

export default function Settings() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoadingAuth, logout } = useAuth();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      // The platform exposes no direct user-deletion SDK call, so we log a
      // deletion request (admin-processable) to the database and end the
      // session. An admin can then complete the removal from the dashboard.
      await base44.entities.AccountDeletionRequest.create({
        user_email: user?.email || "",
        user_id: user?.id || "",
        reason: "User-initiated deletion from app settings",
        status: "pending",
      });
      logout(false);
      toast({
        title: "Account deletion requested",
        description: "Your request has been logged and your session has ended.",
      });
      navigate("/");
    } catch {
      toast({ title: "Could not submit deletion request", variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };

  const handleSignOut = () => {
    logout(false);
    toast({ title: "Signed out" });
    navigate("/");
  };

  return (
    <div className="charity-site">
      <BackHeader title="Settings" />
      <main className="section" style={{ minHeight: "70vh" }}>
        <div className="wrap" style={{ maxWidth: 560 }}>
          <span className="kicker">Account</span>

          {isLoadingAuth ? (
            <p style={{ color: "var(--ink-soft)" }}>Loading…</p>
          ) : isAuthenticated && user ? (
            <div className="card">
              <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1.2rem" }}>
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: "50%",
                    background: "linear-gradient(135deg,var(--green-600),var(--green-500))",
                    color: "#fff",
                    display: "grid",
                    placeItems: "center",
                    fontFamily: "var(--font-head)",
                    fontSize: "1.4rem",
                    fontWeight: 700,
                    flex: "none",
                  }}
                >
                  {(user.full_name || user.email || "?").charAt(0).toUpperCase()}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontFamily: "var(--font-head)", fontWeight: 700, fontSize: "1.2rem" }}>
                    {user.full_name || "Member"}
                  </div>
                  <div style={{ color: "var(--ink-soft)", fontSize: ".9rem", wordBreak: "break-all" }}>
                    {user.email}
                  </div>
                </div>
              </div>

              <div style={{ borderTop: "1px dashed var(--line)", paddingTop: "1.2rem", marginTop: "1.2rem" }}>
                <h4 style={{ fontFamily: "var(--font-head)", marginBottom: ".8rem" }}>Account</h4>
                <button type="button" className="btn btn--ghost btn--block" onClick={handleSignOut}>
                  Sign out
                </button>
              </div>

              <div style={{ borderTop: "1px dashed var(--line)", paddingTop: "1.2rem", marginTop: "1.2rem" }}>
                <h4 style={{ fontFamily: "var(--font-head)", marginBottom: ".4rem" }}>Danger zone</h4>
                <p style={{ color: "var(--ink-soft)", fontSize: ".9rem", marginBottom: "1rem" }}>
                  Ask us to delete your account and your data from {CONFIG.orgName}. Your request is logged and an
                  administrator completes the removal; once processed it cannot be undone.
                </p>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <button
                      type="button"
                      className="btn"
                      style={{ background: "linear-gradient(135deg,#dc2626,#b91c1c)" }}
                    >
                      Request account deletion
                    </button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Request account deletion?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This sends a deletion request to {CONFIG.orgName} and ends your session. An administrator
                        removes your account and data after the request is received.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleDelete}
                        disabled={deleting}
                        style={{ background: "hsl(var(--destructive))", color: "hsl(var(--destructive-foreground))" }}
                      >
                        {deleting ? "Sending…" : "Send request"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>

              {user.role === "admin" && (
                <div style={{ borderTop: "1px dashed var(--line)", paddingTop: "1.2rem", marginTop: "1.2rem" }}>
                  <h4 style={{ fontFamily: "var(--font-head)", marginBottom: ".4rem" }}>Admin</h4>
                  <p style={{ color: "var(--ink-soft)", fontSize: ".9rem", marginBottom: "1rem" }}>
                    Record money received outside the app, with its currency and the date it arrived.
                  </p>
                  <Link to="/admin/donations" className="btn btn--ghost btn--block">
                    Record a donation
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <div className="card">
              <p style={{ color: "var(--ink-soft)", marginBottom: "1rem" }}>
                You're not signed in. Sign in to manage your account.
              </p>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => base44.auth.redirectToLogin()}
              >
                Sign in
              </button>
            </div>
          )}

          <div style={{ display: "flex", gap: "1.4rem", justifyContent: "center", marginTop: "1.6rem", fontSize: ".9rem" }}>
            <Link to="/privacy-policy" style={{ color: "var(--green-600)", fontWeight: 600 }}>Privacy Policy</Link>
            <Link to="/support" style={{ color: "var(--green-600)", fontWeight: 600 }}>Support</Link>
          </div>
        </div>
      </main>
    </div>
  );
}