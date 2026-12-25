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
