/** Age ranges that mean the person is under 18. Not offered in the beta. */
export const UNDER_18_AGE_IDS = ["14-18"] as const;

export const ADULTS_ONLY_TITLE = "Soul Kindred is for adults 18+";

export const ADULTS_ONLY_MESSAGE =
    "This beta is only for adults 18 and over. If you are under 18, we can't continue. Please talk with a parent, a guardian, or another trusted adult.";

export function isUnder18AgeRange(ageRange: string | null | undefined): boolean {
    return !!ageRange && (UNDER_18_AGE_IDS as readonly string[]).includes(ageRange);
}

/** Visible label and the screen-reader name for the age checkbox. */
export const ADULT_CONFIRM_LABEL = "I am 18 or older";

export const ADULT_CONFIRM_HELP = "Soul Kindred is for adults 18 and over.";

export const ADULT_CONFIRM_HINT =
    "Required. Soul Kindred is for adults 18 and over.";

export const ADULT_CONFIRM_ERROR =
    'Please check "I am 18 or older" so we can continue.';

/**
 * Why the age step cannot continue, or null when it can.
 * Under 18 still blocks even if the box is checked.
 */
export function ageGateMessage(
    ageRange: string | null | undefined,
    confirmedAdult: boolean,
): string | null {
    if (isUnder18AgeRange(ageRange)) return ADULTS_ONLY_MESSAGE;
    if (!ageRange && !confirmedAdult) {
        return 'Please choose your age range, and check "I am 18 or older" so we can continue.';
    }
    if (!ageRange) return "Please select your age range.";
    if (!confirmedAdult) return ADULT_CONFIRM_ERROR;
    return null;
}

/** Client-side only: the date is never sent to Clerk or Convex. */
export function birthDateStatus(input: string, today = new Date()): "invalid" | "underage" | "adult" {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.trim());
    if (!match) return "invalid";
    const [, yyyy, mm, dd] = match;
    const year = Number(yyyy);
    const month = Number(mm);
    const day = Number(dd);
    const birth = new Date(year, month - 1, day);
    if (year < 1900 || birth.getFullYear() !== year || birth.getMonth() !== month - 1 ||
        birth.getDate() !== day || birth > today) return "invalid";
    const hadBirthday = today.getMonth() + 1 > month ||
        (today.getMonth() + 1 === month && today.getDate() >= day);
    return today.getFullYear() - year - Number(!hadBirthday) >= 18 ? "adult" : "underage";
}
