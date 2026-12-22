import { supabase } from '../supabase.js';

// Supabase returns at most 1000 rows per request, so read long lists in pages.
export async function fetchRows(makeQuery, max = Infinity) {
  const rows = [];
  for (let from = 0; from < max; from += 1000) {
    const size = Math.min(1000, max - from);
    const { data, error } = await makeQuery().range(from, from + size - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < size) break;
  }
  return rows;
}

// Looks up rows for many ids in small batches, which keeps request URLs short.
export async function fetchByIds(table, column, ids) {
  const batches = [];
  for (let i = 0; i < ids.length; i += 100) batches.push(ids.slice(i, i + 100));
  const results = await Promise.all(
    batches.map((batch) => supabase.from(table).select('*').in(column, batch)),
  );
  return results.flatMap(({ data, error }) => {
    if (error) throw error;
    return data;
  });
}
