import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import GoogleIcon from "@/components/GoogleIcon";
import AppleIcon from "@/components/AppleIcon";
import { signInWithProvider } from "@/lib/authMfaFlow";
import { Capacitor } from "@capacitor/core";

// Google and Apple sign-in both open a hosted page that the iOS app's web view cannot
// finish, so they are offered on the website only.
export default function ProviderSignIn({ returnTo = "/", appleLabel = "Sign in with Apple" }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  if (Capacitor.isNativePlatform()) return null;

  const start = async (provider) => {
    setError("");
    setBusy(provider);
    try {
      await signInWithProvider(provider, returnTo);
    } catch (err) {
      setBusy("");
      setError(err.message || "Could not start sign-in. Please try again.");
    }
  };

  return (
    <div className="mb-6">
      <Button
        variant="outline"
        className="w-full h-12 text-sm font-medium"
        onClick={() => start("google")}
        disabled={!!busy}
      >
        <GoogleIcon className="w-5 h-5 mr-2" />
        Continue with Google
      </Button>

      <Button
        className="w-full h-12 text-sm font-medium mt-3 bg-foreground text-background hover:bg-foreground/90"
        onClick={() => start("apple")}
        disabled={!!busy}
      >
        <AppleIcon className="w-5 h-5 mr-2" />
        {appleLabel}
      </Button>

      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}

      <div className="relative mt-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-3 text-muted-foreground">or</span>
        </div>
      </div>
    </div>
  );
}