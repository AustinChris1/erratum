// NPI check digit is Luhn over the constant prefix 80840 plus the first nine digits (45 CFR 162.406).
export function npiCheckDigit(first9: string): number {
  if (!/^\d{9}$/.test(first9)) throw new Error("npiCheckDigit needs exactly nine digits");
  const payload = "80840" + first9;
  let sum = 0;
  let double = true;
  for (let i = payload.length - 1; i >= 0; i--) {
    let d = payload.charCodeAt(i) - 48;
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return (10 - (sum % 10)) % 10;
}

export function isValidNpi(npi: string | null | undefined): boolean {
  if (!npi || !/^\d{10}$/.test(npi)) return false;
  if (npi[0] !== "1" && npi[0] !== "2") return false;
  return npiCheckDigit(npi.slice(0, 9)) === Number(npi[9]);
}
