/** Age ranges that mean the person is under 18. Not offered in the beta. */
export const UNDER_18_AGE_IDS = ["14-18"] as const;

export const ADULTS_ONLY_TITLE = "Soul Kindred is for adults 18+";

export const ADULTS_ONLY_MESSAGE =
    "This beta is only for adults 18 and over. If you are under 18, we can't continue. Please talk with a parent, a guardian, or another trusted adult.";

export function isUnder18AgeRange(ageRange: string | null | undefined): boolean {
    return !!ageRange && (UNDER_18_AGE_IDS as readonly string[]).includes(ageRange);
}
