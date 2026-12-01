// Recording mode (?anon=1): show initials and a masked NPI so a public demo video names no clinician.
export const isAnon = () => typeof window !== "undefined" && new URLSearchParams(window.location.search).has("anon");
export const anonName = (n: string) => n.split(/\s+/).filter(Boolean).map((w) => `${w[0]}.`).join(" ");
export const anonNpi = (n: string | null | undefined) => (n ? `${n.slice(0, 2)}••••••${n.slice(-2)}` : n ?? null);

export function scrubber(on: boolean, names: (string | null | undefined)[], npi: string | null | undefined) {
  const list = names.filter((x): x is string => !!x && x.trim().length > 2).sort((a, b) => b.length - a.length);
  return (text: string) => {
    if (!on) return text;
    let t = text;
    for (const n of list) t = t.split(n).join(anonName(n));
    if (npi) t = t.split(npi).join(anonNpi(npi) as string);
    return t;
  };
}
