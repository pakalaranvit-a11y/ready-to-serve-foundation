// Shared spam rules for donor-submitted payment reports (BankTransfer).
// Used both when a report is submitted and when an admin re-screens an existing one.

export const LINK = /(https?:\/\/|www\.|\.com|\.ru|\.xyz|<|>)/i;

// alreadySaved: true when the record is already stored, so its own row counts in the totals.
export async function screeningReason(BT, record, alreadySaved) {
  const text = `${record.donor_name} ${record.reference} ${record.contact} ${record.message}`;
  if (LINK.test(text)) return "contains links or code";

  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const sameName = await BT.count({ donor_name: record.donor_name, created_date: { $gte: since } });
  if (record.donor_name !== "Anonymous" && sameName > (alreadySaved ? 3 : 2)) return "repeat submissions";

  if (record.reference) {
    const dupes = await BT.count({ reference: record.reference, amount: record.amount });
    if (dupes > (alreadySaved ? 1 : 0)) return "duplicate report";
  }
  return "";
}