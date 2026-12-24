import { expect, test } from "vitest";
import { ownMatchingJournalRows, formatJournalExport } from "../src/lib/journalExport";
import { readFileSync } from "node:fs";

const entries = [
  { userId: "a", text: "A quiet lake", timestamp: 1 },
  { userId: "a", text: "Private unrelated note", timestamp: 2 },
  { userId: "b", text: "B quiet lake", timestamp: 3 },
];
test("export includes only shown matches owned by the current account", () => {
  const rows = ownMatchingJournalRows(entries, "a", " lake ");
  expect(rows).toEqual([entries[0]]);
  expect(formatJournalExport(rows)).toContain("A quiet lake");
  expect(formatJournalExport(rows)).not.toContain("Private unrelated note");
  expect(formatJournalExport(rows)).not.toContain("B quiet lake");
  expect(ownMatchingJournalRows(entries, "b", "")).toEqual([entries[2]]);
  expect(ownMatchingJournalRows(entries, "c", "")).toEqual([]);
});
