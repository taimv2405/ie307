import { readFile } from "node:fs/promises";
import type { JlptLevel, KarutaPair } from "@ie307/contracts";
import { Injectable } from "@nestjs/common";

export type KarutaRow = KarutaPair & {
  level: JlptLevel;
  family: string;
  alsoFits: string[];
  mightFit: string[];
  situation: string;
  situationReading: string;
  ending: string;
  endingReading: string;
  situationVi: string;
  situationEn: string;
};

const FILE = new URL("../data/karuta-pairs.tsv", import.meta.url);

export function readKarutaRows(text: string): KarutaRow[] {
  const [header, ...lines] = text.replace(/\r/g, "").trimEnd().split("\n");
  const names = header.split("\t");
  return lines.map((line) => {
    const cells = line.split("\t");
    const row = Object.fromEntries(
      names.map((name, index) => [name, cells[index]?.trim() ?? ""]),
    );
    const toIds = (ids: string) => (ids ? ids.split("|") : []);
    return {
      ...row,
      alsoFits: toIds(row.alsoFits),
      mightFit: toIds(row.mightFit),
    } as unknown as KarutaRow;
  });
}

export const toKarutaPair = ({
  id,
  noun,
  nounReading,
  particle,
  verb,
  verbReading,
  vi,
  en,
}: KarutaRow): KarutaPair => ({
  id,
  noun,
  nounReading,
  particle,
  verb,
  verbReading,
  vi,
  en,
});

@Injectable()
export class KarutaLibrary {
  private source: Promise<KarutaRow[]> | null = null;
  private rows: KarutaRow[] | null = null;

  load(): Promise<KarutaRow[]> {
    this.source ??= readFile(FILE, "utf8").then((text) => {
      this.rows = readKarutaRows(text);
      return this.rows;
    });
    return this.source;
  }

  get loaded(): KarutaRow[] {
    if (!this.rows) throw new Error("The karuta pairs have not been loaded");
    return this.rows;
  }
}
