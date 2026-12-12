/**
 * WCAG 2.2 success criteria the checks cite. A copy of eslint-plugin-a11y-gate's table (packages/eslint-plugin/src/utils/wcag.ts),
 * so static and rendered messages read the same; tests/wcag.test.ts keeps the two in sync.
 */
export type WcagLevel = "A" | "AA" | "AAA";

export interface WcagCriterion {
  id: string;
  name: string;
  level: WcagLevel;
}

const TABLE: [id: string, name: string, level: WcagLevel][] = [
  ["1.1.1", "Non-text Content", "A"],
  ["1.2.1", "Audio-only and Video-only (Prerecorded)", "A"],
  ["1.2.2", "Captions (Prerecorded)", "A"],
  ["1.2.3", "Audio Description or Media Alternative (Prerecorded)", "A"],
  ["1.2.4", "Captions (Live)", "AA"],
  ["1.2.5", "Audio Description (Prerecorded)", "AA"],
  ["1.3.1", "Info and Relationships", "A"],
  ["1.3.2", "Meaningful Sequence", "A"],
  ["1.3.3", "Sensory Characteristics", "A"],
  ["1.3.4", "Orientation", "AA"],
  ["1.3.5", "Identify Input Purpose", "AA"],
  ["1.4.1", "Use of Color", "A"],
  ["1.4.2", "Audio Control", "A"],
  ["1.4.3", "Contrast (Minimum)", "AA"],
  ["1.4.4", "Resize Text", "AA"],
  ["1.4.5", "Images of Text", "AA"],
  ["1.4.6", "Contrast (Enhanced)", "AAA"],
  ["1.4.10", "Reflow", "AA"],
  ["1.4.11", "Non-text Contrast", "AA"],
  ["1.4.12", "Text Spacing", "AA"],
  ["1.4.13", "Content on Hover or Focus", "AA"],
  ["2.1.1", "Keyboard", "A"],
  ["2.1.2", "No Keyboard Trap", "A"],
  ["2.1.4", "Character Key Shortcuts", "A"],
  ["2.2.1", "Timing Adjustable", "A"],
  ["2.2.2", "Pause, Stop, Hide", "A"],
  ["2.3.1", "Three Flashes or Below Threshold", "A"],
  ["2.4.1", "Bypass Blocks", "A"],
  ["2.4.2", "Page Titled", "A"],
  ["2.4.3", "Focus Order", "A"],
  ["2.4.4", "Link Purpose (In Context)", "A"],
  ["2.4.5", "Multiple Ways", "AA"],
  ["2.4.6", "Headings and Labels", "AA"],
  ["2.4.7", "Focus Visible", "AA"],
  ["2.4.9", "Link Purpose (Link Only)", "AAA"],
  ["2.4.11", "Focus Not Obscured (Minimum)", "AA"],
  ["2.5.1", "Pointer Gestures", "A"],
  ["2.5.2", "Pointer Cancellation", "A"],
  ["2.5.3", "Label in Name", "A"],
  ["2.5.4", "Motion Actuation", "A"],
  ["2.5.7", "Dragging Movements", "AA"],
  ["2.5.8", "Target Size (Minimum)", "AA"],
  ["3.1.1", "Language of Page", "A"],
  ["3.1.2", "Language of Parts", "AA"],
  ["3.2.1", "On Focus", "A"],
  ["3.2.2", "On Input", "A"],
  ["3.2.3", "Consistent Navigation", "AA"],
  ["3.2.4", "Consistent Identification", "AA"],
  ["3.2.6", "Consistent Help", "A"],
  ["3.3.1", "Error Identification", "A"],
  ["3.3.2", "Labels or Instructions", "A"],
  ["3.3.3", "Error Suggestion", "AA"],
  ["3.3.4", "Error Prevention (Legal, Financial, Data)", "AA"],
  ["3.3.7", "Redundant Entry", "A"],
  ["3.3.8", "Accessible Authentication (Minimum)", "AA"],
  ["4.1.1", "Parsing (obsolete in WCAG 2.2)", "A"],
  ["4.1.2", "Name, Role, Value", "A"],
  ["4.1.3", "Status Messages", "AA"],
];

export const WCAG: ReadonlyMap<string, WcagCriterion> = new Map(
  TABLE.map(([id, name, level]) => [id, { id, name, level }]),
);

/** `"1.4.3 Contrast (Minimum), Level AA"`, or the bare id for an id the table does not know. */
export function describeCriterion(id: string): string {
  const criterion = WCAG.get(id);
  return criterion ? `${criterion.id} ${criterion.name}, Level ${criterion.level}` : id;
}

/** `"WCAG 2.1.1 Keyboard, Level A; 4.1.2 Name, Role, Value, Level A"`. */
export function describeCriteria(ids: readonly string[]): string {
  return ids.length === 0 ? "" : `WCAG ${ids.map(describeCriterion).join("; ")}`;
}

/**
 * The criteria in axe-core's tags: `wcag143` is 1.4.3, `wcag1411` is 1.4.11. Version tags (`wcag2aa`,
 * `wcag21a`) and other tags are skipped.
 */
export function criteriaFromAxeTags(tags: readonly string[]): string[] {
  const ids: string[] = [];
  for (const tag of tags) {
    const match = /^wcag(\d)(\d)(\d+)$/.exec(tag);
    if (match) ids.push(`${match[1]}.${match[2]}.${match[3]}`);
  }
  return ids;
}
