type JournalRow = { userId: string; text: string; timestamp: number };

// A stale query result from another signed-in account is never eligible for display or export.
export function ownMatchingJournalRows<T extends JournalRow>(rows: readonly T[] | undefined, userId: string, search: string): T[] {
  const query = search.trim().toLowerCase();
  return (rows ?? []).filter(row => row.userId === userId && (!query || row.text.toLowerCase().includes(query)));
}
export function formatJournalExport(rows: readonly JournalRow[]): string {
  return rows.map(row => `${new Date(row.timestamp).toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
  })}\n${row.text.trim()}`).join('\n\n---\n\n');
}

type ExportRow = JournalRow & { _id: string };
export type JournalExportConfirmation = {
  userId: string;
  search: string;
  rows: readonly ExportRow[];
};

// Only an explicit user action creates this in-memory selection. Never persist it.
export function prepareJournalExport(rows: readonly ExportRow[] | undefined, userId: string, search: string): JournalExportConfirmation | null {
  const shown = ownMatchingJournalRows(rows, userId, search);
  if (!userId || !shown.length) return null;
  return { userId, search, rows: shown.map(({ _id, userId, text, timestamp }) => ({ _id, userId, text, timestamp })) };
}

// A live query can change between the first tap and the confirmation. Even if the
// count stays the same, a different entry, order or revised text needs new consent.
export function confirmedJournalExport(
  confirmation: JournalExportConfirmation | null,
  rows: readonly ExportRow[] | undefined,
  userId: string,
  search: string,
): string | null {
  if (!confirmation || !userId || confirmation.userId !== userId || confirmation.search !== search) return null;
  const shown = ownMatchingJournalRows(rows, userId, search);
  if (!shown.length || shown.length !== confirmation.rows.length) return null;
  if (!shown.every((row, i) => {
    const selected = confirmation.rows[i];
    return selected.userId === userId && row._id === selected._id &&
      row.timestamp === selected.timestamp && row.text === selected.text;
  })) return null;
  return formatJournalExport(shown);
}
