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
import type * as billing from "../billing.js";
import type * as chat from "../chat.js";
import type * as companions from "../companions.js";
import type * as conversations from "../conversations.js";
import type * as journeys from "../journeys.js";
import type * as memories from "../memories.js";
import type * as lib_auth from "../lib/auth.js";
import type * as messages from "../messages.js";
import type * as progress from "../progress.js";
import type * as reflections from "../reflections.js";
import type * as rateLimit from "../rateLimit.js";
import type * as users from "../users.js";
import type * as voice from "../voice.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  account: typeof account;
  billing: typeof billing;
  chat: typeof chat;
  companions: typeof companions;
  conversations: typeof conversations;
  journeys: typeof journeys;
  memories: typeof memories;
  "lib/auth": typeof lib_auth;
  messages: typeof messages;
  progress: typeof progress;
  rateLimit: typeof rateLimit;
  reflections: typeof reflections;
  users: typeof users;
  voice: typeof voice;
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
