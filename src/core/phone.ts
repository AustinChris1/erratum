export type PhoneCheck = {
  raw: string;
  digits: string;
  dialable: boolean;
  reason: string | null;
  display: string;
};

const fmt = (d: string) => (d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : d);

// North American Numbering Plan shape rules only; a dialable number can still be disconnected.
export function checkUsPhone(raw: string): PhoneCheck {
  let digits = (raw ?? "").replace(/\D/g, "");
  if (digits.length === 11 && digits[0] === "1") digits = digits.slice(1);
  const bad = (reason: string): PhoneCheck => ({ raw, digits, dialable: false, reason, display: raw });
  if (digits.length === 0) return bad("No digits in the listed phone field.");
  if (digits.length !== 10) return bad(`Has ${digits.length} digits. A US number needs 10.`);
  if (digits[0] === "1") return bad("Looks like a leading 1 followed by only 9 digits.");
  if (digits[0] === "0") return bad("Area code cannot start with 0.");
  if (digits[1] === "1" && digits[2] === "1") return bad(`${digits.slice(0, 3)} is a service code, not an area code.`);
  if (digits[3] === "0" || digits[3] === "1") return bad("Local exchange cannot start with 0 or 1.");
  if (/^(\d)\1{9}$/.test(digits)) return bad("Repeated single digit, a placeholder value.");
  if (digits === "1234567890" || digits.endsWith("5550100") || /^\d{3}55501\d\d$/.test(digits))
    return bad("Reserved or placeholder number.");
  return { raw, digits, dialable: true, reason: null, display: fmt(digits) };
}

// Plan-Net may put phones on the clinician's role, the office location, or both; read all of them.
export function listingPhones(l: { phones: string[]; locations: { phones: string[] }[] }): string[] {
  return [...new Set([...(l.phones ?? []), ...(l.locations ?? []).flatMap((x) => x.phones ?? [])])];
}
