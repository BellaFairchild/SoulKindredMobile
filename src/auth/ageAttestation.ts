// A one-shot in-memory handoff tied to the newly verified Clerk user. If the
// app restarts before writing eligibility, the user sees the date check again.
let pendingUser: string | undefined;
export function rememberAgePass(user: string) { pendingUser = user; }
export function hasAgePass(user: string) { return pendingUser === user; }
export function clearAgePass(user: string) { if (pendingUser === user) pendingUser = undefined; }
