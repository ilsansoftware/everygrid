// ---------------------------------------------------------------------------
// The sort clause of a search query: `… order by <field> [asc|desc]`
// ---------------------------------------------------------------------------
//
// The filter grammar (everygrid-wasm/src/filter.rs) has no ordering. A clause at the end of the
// query sets the grid's sort instead — the same sort a header click sets — and is split off before
// the query reaches the engine, so the filter, highlighting, export and serverFetcher only ever see
// the filter part. `field(desc)` would have read as "field contains desc", hence a clause of its own.

export interface QuerySort {
  field: string;
  direction: 'asc' | 'desc';
}

// Only at the very end and at top level: a clause inside parentheses ends in `)`, which a field key
// can't contain. A `&&` / `||` left dangling in front of it is dropped with it.
const CLAUSE = /(^|[\s&|])order\s+by\s+([^\s()&|]+)(?:\s+(asc|desc))?\s*$/i;

/**
 * Splits the sort clause off a query. With `keys` (the grid's top-level fields), the field is matched
 * case-insensitively and given its real spelling, and a clause naming no field is left as text.
 */
export function splitQuerySort(text: string, keys?: string[]): {filter: string; sort: QuerySort | null} {
  const m = CLAUSE.exec(text);
  const field = m && (keys && keys.length > 0 ? keys.find(k => k.toLowerCase() === m[2].toLowerCase()) : m[2]);
  if (!m || !field) { return {filter: text.trim(), sort: null}; }
  const filter = text.slice(0, m.index + m[1].length).replace(/\s*(&&|\|\|)?\s*$/, '').trim();
  return {filter, sort: {field, direction: m[3]?.toLowerCase() === 'desc' ? 'desc' : 'asc'}};
}

/** The query with its sort clause replaced by `sort`, or removed when `sort` is null. */
export function withQuerySort(text: string, sort: QuerySort | null): string {
  const {filter} = splitQuerySort(text);
  return sort ? `${filter}${filter ? ' ' : ''}order by ${sort.field} ${sort.direction}` : filter;
}

/** An AI answer that only orders the rows (`order by joined desc`) keeps the current filter. */
export function mergeAiQuery(current: string, answer: string): string {
  const next = splitQuerySort(answer);
  return !next.filter && next.sort ? withQuerySort(current, next.sort) : answer;
}
