// Safe logging helpers.
// Rule: never log emails, message text, tokens or other personal data, even in dev.
// These only print while developing (__DEV__) and print nothing in a real build.
/* eslint-disable no-console */
export const devLog = (...args: unknown[]) => {
    if (__DEV__) console.log(...args);
};

export const devWarn = (...args: unknown[]) => {
    if (__DEV__) console.warn(...args);
};

export const devError = (...args: unknown[]) => {
    if (__DEV__) console.error(...args);
};
