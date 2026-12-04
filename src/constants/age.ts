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

export const ADULT_CONFIRM_HELP =
    "Please check this box. It lets us continue with you.";

export const ADULT_CONFIRM_HINT =
    "Required. Please check this box. It lets us continue with you.";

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
