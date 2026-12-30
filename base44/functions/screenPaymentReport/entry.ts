import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";
import { requireAdmin } from "../../shared/requireAdmin.ts";
import { screeningReason } from "../../shared/paymentScreening.ts";

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const denied = await requireAdmin(base44);
    if (denied) return denied;

    const { id } = await req.json().catch(() => ({}));
    if (!id) return Response.json({ error: "id required" }, { status: 400 });
    const BT = base44.asServiceRole.entities.BankTransfer;
    const r = await BT.get(id).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!r) return Response.json({ skipped: true });

    const reason = await screeningReason(BT, r, true);
    if (reason) {
      await BT.delete(id);
      return Response.json({ removed: true, reason });
    }
    return Response.json({ removed: false });
  } catch (error) {
    if (error.status === 429) {
      const { headers } = error.originalError?.response ?? error.response ?? error;
      return Response.json({ error: error.message }, { status: 429, headers: { "Retry-After": headers?.get?.("retry-after") ?? "60" } });
    }
    return Response.json({ error: error.message }, { status: 500 });
  }
}