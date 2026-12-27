import type { ActivityPhrase, KarutaKeepRequest } from "@ie307/contracts";
import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { inArray, sql } from "drizzle-orm";
import type { Database } from "../../db/relations.js";
import { activityPhrases, karutaRecords } from "../../db/schema.js";
import { toActivityPhrase } from "../../today/phrases/activity-phrase.js";
import { getRecordChanges, type KarutaMatch } from "./karuta.js";
import { KarutaLibrary, type KarutaRow } from "./karuta-library.js";
import type { KarutaRecords } from "./karuta-pack.js";

export type KarutaDeal = {
  rows: KarutaRow[];
  records: ReadonlyMap<number, KarutaRecords>;
};

@Injectable()
export class KarutaStore {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly library: KarutaLibrary,
  ) {}

  async load(playerIds: number[]): Promise<KarutaDeal> {
    const rows = await this.library.load();
    const saved = await this.db
      .select()
      .from(karutaRecords)
      .where(inArray(karutaRecords.userId, playerIds));
    const records = new Map(
      playerIds.map((id) => [
        id,
        new Map(
          saved
            .filter(({ userId }) => userId === id)
            .map((record) => [record.pairId, record]),
        ),
      ]),
    );
    return { rows, records };
  }

  async save(match: KarutaMatch, playerIds: number[]): Promise<void> {
    const values = playerIds.flatMap((userId) =>
      getRecordChanges(match, userId).map((change) => ({ userId, ...change })),
    );
    if (values.length === 0) return;
    await this.db
      .insert(karutaRecords)
      .values(values)
      .onConflictDoUpdate({
        target: [karutaRecords.userId, karutaRecords.pairId],
        set: {
          reads: sql`${karutaRecords.reads} + excluded.reads`,
          takes: sql`${karutaRecords.takes} + excluded.takes`,
          bestMs: sql`least(${karutaRecords.bestMs}, excluded.best_ms)`,
          lastReadAt: sql`now()`,
        },
      });
  }

  async keep(
    userId: number,
    { pairId, meaningIn }: KarutaKeepRequest,
  ): Promise<ActivityPhrase> {
    const row = (await this.library.load()).find(({ id }) => id === pairId);
    if (!row) throw new NotFoundException(`There is no pair ${pairId}`);
    const text = row.noun + row.particle + row.verb;
    const mark = row.ending.endsWith("？") ? "" : "。";
    const exampleText = `${row.situation}${row.ending}${mark}`;
    const half = row.noun + row.particle;
    const phrase = {
      meaning: row[meaningIn],
      exampleText,
      exampleTranslation:
        meaningIn === "vi" ? row.situationVi : row.situationEn,
      exampleSpans: [
        {
          start: row.situation.length - half.length,
          end: row.situation.length + row.ending.replace(/？$/, "").length,
        },
      ],
    };
    const [saved] = await this.db
      .insert(activityPhrases)
      .values({
        ...phrase,
        id: `karuta-${userId}-${pairId}`,
        language: "ja",
        userId,
        text,
        pronunciation: row.nounReading + row.particle + row.verbReading,
        sortOrder: 0,
      })
      .onConflictDoUpdate({ target: activityPhrases.id, set: phrase })
      .returning();
    return toActivityPhrase(saved);
  }
}
