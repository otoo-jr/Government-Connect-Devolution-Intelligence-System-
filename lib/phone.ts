export function normalizePhone(phone: string): string {
  let cleaned = phone.replace(/[\s\-()]/g, "");

  if (cleaned.startsWith("+254")) {
    // already canonical
  } else if (cleaned.startsWith("254")) {
    cleaned = "+" + cleaned;
  } else if (cleaned.startsWith("0")) {
    cleaned = "+254" + cleaned.substring(1);
  } else if (/^\d{9}$/.test(cleaned)) {
    cleaned = "+254" + cleaned;
  } else if (!cleaned.startsWith("+")) {
    cleaned = "+254" + cleaned;
  }

  return cleaned;
}

export function isValidKenyanPhone(phone: string): boolean {
  const normalized = normalizePhone(phone);
  return /^\+254[17]\d{8}$/.test(normalized);
}

export function maskPhone(phone: string): string {
  if (!phone || phone.length < 6) return phone;
  const first = phone.slice(0, 6);
  const masked = "*".repeat(Math.max(0, phone.length - 8));
  const last = phone.slice(-2);
  return `${first}${masked}${last}`;
}
