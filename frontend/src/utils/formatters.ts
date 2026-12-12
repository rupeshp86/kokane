export function isUuid(value?: string | null): boolean {
  return Boolean(value && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value));
}

// Utility: Returns only the fields in current that differ from initial (partial/dirty diff)
export function getDirtyFields<T extends Record<string, any>>(initial: T, current: T): Partial<T> {
  const diff: Partial<T> = {};
  for (const key of Object.keys(current) as (keyof T)[]) {
    if (current[key] !== initial[key]) {
      diff[key] = current[key];
    }
  }
  return diff;
}

export function safeParseDate(val?: string | null): Date | null {
  if (!val) return null;
  if (typeof val === "string") {
    // If string has ISO date-time like YYYY-MM-DDTHH:mm or YYYY-MM-DD HH:mm, parse in local chamber time
    // to prevent UTC timezone shifts from pushing morning court hearings (10:30 AM) into late evening (4:00 PM)
    const dtMatch = val.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/);
    if (dtMatch) {
      return new Date(
        Number(dtMatch[1]),
        Number(dtMatch[2]) - 1,
        Number(dtMatch[3]),
        Number(dtMatch[4]),
        Number(dtMatch[5]),
        Number(dtMatch[6] || 0)
      );
    }
    const dMatch = val.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dMatch) {
      return new Date(Number(dMatch[1]), Number(dMatch[2]) - 1, Number(dMatch[3]));
    }
  }
  const d = new Date(val);
  return isNaN(d.getTime()) ? null : d;
}

export function numberToWordsInr(amount: number): string {
  if (!amount || amount <= 0) return "Zero Rupees Only";
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  function numToWords(n: number): string {
    let str = "";
    if (n >= 10000000) {
      str += numToWords(Math.floor(n / 10000000)) + " Crore ";
      n %= 10000000;
    }
    if (n >= 100000) {
      str += numToWords(Math.floor(n / 100000)) + " Lakh ";
      n %= 100000;
    }
    if (n >= 1000) {
      str += numToWords(Math.floor(n / 1000)) + " Thousand ";
      n %= 1000;
    }
    if (n >= 100) {
      str += ones[Math.floor(n / 100)] + " Hundred ";
      n %= 100;
    }
    if (n > 0) {
      if (str !== "") str += "and ";
      if (n < 20) {
        str += ones[n] + " ";
      } else {
        str += tens[Math.floor(n / 10)] + " ";
        if (n % 10) str += ones[n % 10] + " ";
      }
    }
    return str.trim();
  }
  return "Rupees " + numToWords(amount) + " Only";
}
