export const LEGAL_DOCUMENTS = ["terms", "privacy"] as const;
export type LegalDocument = (typeof LEGAL_DOCUMENTS)[number];

export type LegalText = {
  title: string;
  updated: string;
  intro: string;
  sections: readonly { title: string; points: readonly string[] }[];
};
