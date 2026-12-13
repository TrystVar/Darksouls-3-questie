/**
 * Global search (spec §10): matches a query against step text, character names,
 * quest titles and boss names. Pure data logic over the bundled dataset; the UI
 * layer filters the hits by current visibility and links to the timeline.
 */
import { idx, type Step } from "./model";

export type SearchMatchKind = "boss" | "character" | "quest" | "step";

export interface SearchHit {
  step: Step;
  /** which field matched, so the UI can hint at it */
  kind: SearchMatchKind;
  /** display label of the matched field value */
  matched: string;
}

/** Steps whose text, boss name, character name or quest title contains the query. */
export function searchSteps(query: string, limit = 50): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const hits: SearchHit[] = [];
  for (const step of idx.stepsSorted) {
    let kind: SearchMatchKind | undefined;
    let matched = "";
    if (step.boss?.name && step.boss.name.toLowerCase().includes(q)) {
      kind = "boss";
      matched = step.boss.name;
    } else if (step.character) {
      const name = idx.characterById.get(step.character)?.name;
      if (name?.toLowerCase().includes(q)) {
        kind = "character";
        matched = name;
      }
    }
    if (!kind) {
      const quest = idx.questById.get(step.quest);
      if (quest?.title.toLowerCase().includes(q)) {
        kind = "quest";
        matched = quest.title;
      }
    }
    if (!kind && step.text.toLowerCase().includes(q)) {
      kind = "step";
      matched = step.text;
    }
    if (kind) hits.push({ step, kind, matched });
    if (hits.length >= limit) break;
  }
  return hits;
}
