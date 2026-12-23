import type { PostgrestError } from "@supabase/supabase-js";

/**
 * "Active this week" comes from creator_search_rows.active_week (SQL 38). Until that SQL is run,
 * the column doesn't exist: the query is tried again without it, so pages keep working and just
 * show the old order with no tag.
 */
export async function tryActive<T>(
  run: (withActive: boolean) => PromiseLike<{ data: T | null; error: PostgrestError | null; count?: number | null }>,
) {
  const first = await run(true);
  if (!first.error || !isMissingColumn(first.error)) return first;
  return run(false);
}

export function isMissingColumn(e: PostgrestError) {
  return e.code === "42703" || /active_week|availability/.test(e.message ?? "");
}
