import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";

// Public: the installed iOS app saves its APNs token on launch, usually before
// anyone signs in, so this endpoint cannot require a session without breaking
// push for donors. Abuse is bounded instead: strict token format, one row per
// token, a per-IP hourly quota, and oldest-first eviction so a flood can never
// permanently lock real devices out of registering.
const TOKEN = /^[0-9a-f]{64,200}$/i;
const MAX_DEVICES = 5000;
const PER_IP_PER_HOUR = 5;
const REFRESH_AFTER_MS = 60 * 60 * 1000;

const sha256 = async (text) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

const callerKey = async (req) => {
  const forwarded = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  const ip = req.headers.get("cf-connecting-ip") || forwarded || req.headers.get("x-real-ip") || "";
  return sha256(`rtf-push:${ip}`);
};

// Per-IP hourly quota. One row per caller key, so the quota table itself cannot be filled.
const overQuota = async (base44, key) => {
  const T = base44.asServiceRole.entities.PushRegistrationThrottle;
  const now = new Date();
  const page = await T.filter({ ip_hash: key }, { limit: 1 });
  const row = (Array.isArray(page) ? page : page.items || [])[0];
  if (!row) {
    await T.create({ ip_hash: key, window_start: now.toISOString(), count: 1 });
    return false;
  }
  const started = Date.parse(row.window_start || "");
  if (!Number.isFinite(started) || now.getTime() - started > 60 * 60 * 1000) {
    await T.update(row.id, { window_start: now.toISOString(), count: 1 });
    return false;
  }
  if ((row.count || 0) >= PER_IP_PER_HOUR) return true;
  await T.update(row.id, { count: (row.count || 0) + 1 });
  return false;
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const { token, platform } = await req.json().catch(() => ({}));
    const value = typeof token === "string" ? token.trim() : "";
    if (!TOKEN.test(value)) {
      return Response.json({ error: "invalid token" }, { status: 400 });
    }
    if (platform !== "ios") return Response.json({ error: "unsupported platform" }, { status: 400 });

    if (await overQuota(base44, await callerKey(req))) {
      return Response.json({ saved: false, reason: "too many registrations" }, { status: 429 });
    }

    const PD = base44.asServiceRole.entities.PushDevice;
    const now = new Date().toISOString();
    // Signed-in callers get their device tied to their account; signed-out donors
    // (most of them) are still accepted, because the app registers on launch.
    const user = await base44.auth.me().catch(() => null);

    // Same token seen before: refresh it instead of adding a duplicate row.
    const page = await PD.filter({ token: value }, { limit: 1 });
    const existing = (Array.isArray(page) ? page : page.items || [])[0];
    if (existing) {
      const patch = {};
      const seen = Date.parse(existing.last_seen || "");
      if (!Number.isFinite(seen) || Date.now() - seen > REFRESH_AFTER_MS) patch.last_seen = now;
      if (user?.email && existing.user_email !== user.email) patch.user_email = user.email;
      if (Object.keys(patch).length) await PD.update(existing.id, patch);
      return Response.json({ saved: true, updated: true });
    }

    // Full table: evict the least recently seen devices so a flood can never
    // block a genuine donor from registering.
    if ((await PD.count({})) >= MAX_DEVICES) {
      const oldest = await PD.list("-last_seen", Math.ceil(MAX_DEVICES * 0.1));
      const rows = Array.isArray(oldest) ? oldest : oldest.items || [];
      await Promise.all(rows.map((r) => PD.delete(r.id)));
    }

    await PD.create({
      token: value,
      platform: "ios",
      last_seen: now,
      ...(user?.email ? { user_email: user.email } : {}),
    });
    return Response.json({ saved: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}