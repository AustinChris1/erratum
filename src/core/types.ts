export type ListingLocation = {
  id: string;
  name: string | null;
  line: string[];
  city: string | null;
  state: string | null;
  postalCode: string | null;
  phones: string[];
};

export type Listing = {
  roleId: string;
  practitionerRef: string | null;
  npi: string | null;
  practitionerName: { family: string | null; given: string[]; text: string | null } | null;
  specialties: string[];
  phones: string[];
  acceptingPatients: string | null;
  active: boolean | null;
  lastUpdated: string | null;
  locations: ListingLocation[];
  networks?: string[];
};

export type NppesTaxonomy = { code: string; desc: string; primary: boolean; state?: string | null; license?: string | null };

export type NppesRecord = {
  number: string;
  name: string;
  credential: string | null;
  status: string | null;
  lastUpdated: string | null;
  taxonomies: NppesTaxonomy[];
  phones: string[];
  addresses: { purpose: string; line: string; city: string; state: string; postalCode: string; phone: string | null }[];
};

export type Provenance = { source: string; url: string; retrievedAt: string; sha256: string };

export type NppesLookup = { status: "found"; record: NppesRecord; provenance: Provenance } | { status: "not_found"; provenance: Provenance } | { status: "error"; message: string };

export type SignalLevel = "ok" | "info" | "caution" | "problem";

export type SignalId =
  | "npi_check_digit"
  | "nppes_status"
  | "nppes_unavailable"
  | "nppes_specialty"
  | "phone_dialable"
  | "phone_in_registry"
  | "shared_phone"
  | "record_age"
  | "oig_exclusion"
  | "accepting_patients";

export type SourceRef = { label: string; url: string };

export type Signal = {
  id: SignalId;
  level: SignalLevel;
  title: string;
  detail: string;
  sources: SourceRef[];
};

export type Overall = "clear" | "call_first" | "contradicted";
