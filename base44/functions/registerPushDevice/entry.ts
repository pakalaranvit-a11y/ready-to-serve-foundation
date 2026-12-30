import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";

// Public: called by the iOS app on launch to save its APNs device token.
// One row per token, validated hex format, and a hard cap on stored devices so the
// open endpoint cannot be used to fill the table.
const TOKEN = /^[0-9a-f]{64,200}$/i;
const MAX_DEVICES = 5000;

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const { token, platform } = await req.json().catch(() => ({}));
    const value = typeof token === "string" ? token.trim() : "";
    if (!TOKEN.test(value)) {
      return Response.json({ error: "invalid token" }, { status: 400 });
    }
    if (platform !== "ios") return Response.json({ error: "unsupported platform" }, { status: 400 });

    const PD = base44.asServiceRole.entities.PushDevice;
    const now = new Date().toISOString();

    // Same token seen before: refresh it instead of adding a duplicate row.
    const page = await PD.filter({ token: value }, { limit: 1 });
    const existing = (Array.isArray(page) ? page : page.items || [])[0];
    if (existing) {
      await PD.update(existing.id, { last_seen: now });
      return Response.json({ saved: true, updated: true });
    }

    const stored = await PD.count({});
    if (stored >= MAX_DEVICES) {
      return Response.json({ saved: false, reason: "device limit reached" });
    }

    await PD.create({ token: value, platform: "ios", last_seen: now });
    return Response.json({ saved: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}