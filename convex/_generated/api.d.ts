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
import type * as body from "../body.js";
import type * as checkIns from "../checkIns.js";
import type * as data_exercises from "../data/exercises.js";
import type * as data_regions from "../data/regions.js";
import type * as demo from "../demo.js";
import type * as feelings from "../feelings.js";
import type * as insights from "../insights.js";
import type * as lib_activity from "../lib/activity.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_checks from "../lib/checks.js";
import type * as lib_followups from "../lib/followups.js";
import type * as lib_insights from "../lib/insights.js";
import type * as lib_model from "../lib/model.js";
import type * as lib_owned from "../lib/owned.js";
import type * as lib_plan from "../lib/plan.js";
import type * as lib_suggest from "../lib/suggest.js";
import type * as library from "../library.js";
import type * as seed from "../seed.js";
import type * as sessions from "../sessions.js";
import type * as settings from "../settings.js";
import type * as templates from "../templates.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  account: typeof account;
  body: typeof body;
  checkIns: typeof checkIns;
  "data/exercises": typeof data_exercises;
  "data/regions": typeof data_regions;
  demo: typeof demo;
  feelings: typeof feelings;
  insights: typeof insights;
  "lib/activity": typeof lib_activity;
  "lib/auth": typeof lib_auth;
  "lib/checks": typeof lib_checks;
  "lib/followups": typeof lib_followups;
  "lib/insights": typeof lib_insights;
  "lib/model": typeof lib_model;
  "lib/owned": typeof lib_owned;
  "lib/plan": typeof lib_plan;
  "lib/suggest": typeof lib_suggest;
  library: typeof library;
  seed: typeof seed;
  sessions: typeof sessions;
  settings: typeof settings;
  templates: typeof templates;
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
