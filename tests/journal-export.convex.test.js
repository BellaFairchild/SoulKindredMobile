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
test("journal export needs a separate confirmation and a new account resets local journal state", () => {
  const screen = readFileSync(new URL("../app/(drawer)/(tabs)/journal.tsx", import.meta.url), "utf8");
  expect(screen).toContain("key={account.userId}");
  expect(screen).toContain("if (!confirmExport || exporting || !filteredEntries.length) return");
  expect(screen).toContain("onPress={() => setConfirmExport(false)}");
  expect(screen).toContain("formatJournalExport(filteredEntries)");
});
