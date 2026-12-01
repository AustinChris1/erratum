export type SpecialtyKey = "psychiatry" | "psychology";

export const SPECIALTIES: Record<SpecialtyKey, { code: string; label: string; plural: string }> = {
  psychiatry: { code: "2084P0800X", label: "Psychiatry", plural: "Psychiatrists" },
  psychology: { code: "103T00000X", label: "Psychologist", plural: "Psychologists" },
};

export function specialtyFamily(code: string): SpecialtyKey | null {
  if (code.startsWith("2084P") || code === "2084F0202X") return "psychiatry";
  if (code.startsWith("103T")) return "psychology";
  return null;
}

// NUCC codes for other licensed mental health professions (NPs, CNSs, social workers, counselors, MFTs).
export function isMentalHealthCode(code: string): boolean {
  return (
    specialtyFamily(code) !== null ||
    code.startsWith("2084") ||
    code === "363LP0808X" ||
    code.startsWith("364SP08") ||
    code.startsWith("1041C") ||
    code.startsWith("101Y") ||
    code.startsWith("106H") ||
    code.startsWith("106E") ||
    code.startsWith("103K")
  );
}

export function labelFor(code: string): string {
  const known: Record<string, string> = {
    "2084P0800X": "Psychiatry",
    "103T00000X": "Psychologist",
  };
  return known[code] ?? code;
}
