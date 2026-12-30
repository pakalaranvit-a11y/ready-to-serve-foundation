import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";
import { screeningReason } from "../../shared/paymentScreening.ts";

// Public: the only way a payment report enters the table. Validates the input and
// screens spam before writing, so no workflow is needed to clean up afterwards.
const clean = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));

    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount < 1 || amount > 10000000) {
      return Response.json({ error: "invalid amount" }, { status: 400 });
    }

    const anonymous = body.anonymous === true;
    const method = clean(body.method, 40);
    const message = clean(body.message, 160);
    const record = {
      donor_name: anonymous ? "Anonymous" : clean(body.donor_name, 60) || "Anonymous",
      amount: Math.round(amount),
      reference: clean(body.reference, 40),
      contact: clean(body.contact, 60),
      message: method ? `[${method}] ${message}`.slice(0, 200) : message,
      status: "pending",
    };

    const BT = base44.asServiceRole.entities.BankTransfer;
    const reason = await screeningReason(BT, record, false);
    // Silently drop junk, the same way the old screening step did.
    if (reason) return Response.json({ saved: true });

    await BT.create(record);
    return Response.json({ saved: true });
  } catch (error) {
    if (error.status === 429) {
      const { headers } = error.originalError?.response ?? error.response ?? error;
      return Response.json({ error: error.message }, { status: 429, headers: { "Retry-After": headers?.get?.("retry-after") ?? "60" } });
    }
    return Response.json({ error: error.message }, { status: 500 });
  }
}