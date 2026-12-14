/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as account from "../account.js";
import type * as chat from "../chat.js";
import type * as conversations from "../conversations.js";
import type * as memories from "../memories.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_progressDays from "../lib/progressDays.js";
import type * as messages from "../messages.js";
import type * as progress from "../progress.js";
import type * as reflections from "../reflections.js";
import type * as rateLimit from "../rateLimit.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  account: typeof account;
  chat: typeof chat;
  conversations: typeof conversations;
  memories: typeof memories;
  "lib/auth": typeof lib_auth;
  "lib/progressDays": typeof lib_progressDays;
  messages: typeof messages;
  progress: typeof progress;
  rateLimit: typeof rateLimit;
  reflections: typeof reflections;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
