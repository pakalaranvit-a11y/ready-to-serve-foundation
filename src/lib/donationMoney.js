// Money helpers. Rupees and dollars are formatted and totalled separately and are
// never added together.

export const currencyOf = (row) => (row?.currency === "USD" ? "USD" : "INR");

export function money(amount, currency = "INR") {
  const n = Number(amount) || 0;
  if (currency === "USD") {
    return `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `₹${n.toLocaleString("en-IN")}`;
}

// One running total per currency. A gift with no currency counts as rupees.
export function splitTotals(rows = []) {
  return rows.reduce(
    (acc, row) => {
      acc[currencyOf(row)] += Number(row.amount) || 0;
      return acc;
    },
    { INR: 0, USD: 0 }
  );
}

// A received_on date is a plain calendar day, so parse it as local time; otherwise
// a negative-offset timezone would show the day before.
export function shownDate(row) {
  if (row?.received_on) return new Date(`${row.received_on}T00:00:00`);
  return new Date(row?.created_date || Date.now());
}