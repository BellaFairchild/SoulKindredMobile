import { expect, test } from "vitest";
import { ownMatchingJournalRows, formatJournalExport, prepareJournalExport, confirmedJournalExport } from "../src/lib/journalExport";
import { readFileSync } from "node:fs";

const entries = [
  { _id: "1", userId: "a", text: "A quiet lake", timestamp: 1 },
  { _id: "2", userId: "a", text: "Private unrelated note", timestamp: 2 },
  { _id: "3", userId: "b", text: "B quiet lake", timestamp: 3 },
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
  expect(screen).toContain("prepareJournalExport(filteredEntries, userId, query)");
  expect(screen).toContain("if (!isFocused || exportLock.current || message === null) return");
  expect(screen).toContain("onPress={() => setExportConfirmation(null)}");
  expect(screen).toContain("confirmedJournalExport(exportConfirmation, filteredEntries, userId, query)");
  expect(screen).toContain("onChangeText={changeSearch}");
  expect(screen).toContain("onPress={() => changeSearch('')}");
});

test("no confirmation, cancelled confirmation or empty results never prepare share text", () => {
  expect(confirmedJournalExport(null, entries, "a", "")).toBeNull();
  expect(prepareJournalExport(entries, "a", "not present")).toBeNull();
  expect(prepareJournalExport(entries, "", "")).toBeNull();
  expect(confirmedJournalExport(prepareJournalExport(entries, "a", "lake"), undefined, "a", "lake")).toBeNull();
});

test("confirmed sharing includes only exact account-owned matches", () => {
  const confirmation = prepareJournalExport(entries, "a", "lake");
  expect(confirmation.rows.map(row => row._id)).toEqual(["1"]);
  const shared = confirmedJournalExport(confirmation, entries, "a", "lake");
  expect(shared).toContain("A quiet lake");
  expect(shared).not.toContain("Private unrelated note");
  expect(shared).not.toContain("B quiet lake");
  expect(confirmedJournalExport(confirmation, entries, "b", "lake")).toBeNull();
  expect(confirmedJournalExport(confirmation, entries, "a", "")).toBeNull();
});

test("live query change invalidates confirmation even if the count stays the same", () => {
  const confirmation = prepareJournalExport(entries, "a", "lake");
  const edited = [{ ...entries[0], text: "A different lake" }, ...entries.slice(1)];
  const replaced = [{ ...entries[0], _id: "new" }, ...entries.slice(1)];
  const retimed = [{ ...entries[0], timestamp: 99 }, ...entries.slice(1)];
  const added = [...entries, { _id: "4", userId: "a", text: "Another lake", timestamp: 4 }];
  for (const rows of [edited, replaced, retimed, added, entries.slice(1)]) {
    expect(confirmedJournalExport(confirmation, rows, "a", "lake")).toBeNull();
  }
  const all = prepareJournalExport(entries, "a", "");
  expect(confirmedJournalExport(all, [...entries].reverse(), "a", "")).toBeNull();
});

test("confirmation is a copy; later changes cannot mutate the approved snapshot", () => {
  const rows = [{ ...entries[0] }];
  const confirmation = prepareJournalExport(rows, "a", "");
  rows[0].text = "Edited private text";
  expect(confirmation.rows[0].text).toBe("A quiet lake");
  expect(confirmedJournalExport(confirmation, rows, "a", "")).toBeNull();
});
