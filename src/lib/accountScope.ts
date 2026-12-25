// null is a confirmed missing record; undefined means loading/unverified.
// Never let a stale record from another Clerk account drive onboarding or writes.
export function accountOwnedRecord<T>(
    record: T | null | undefined,
    userId: string | null | undefined,
    ownerOf: (value: T) => string,
): T | null | undefined {
    if (!userId || record === undefined) return undefined;
    if (record === null) return null;
    return ownerOf(record) === userId ? record : undefined;
}
