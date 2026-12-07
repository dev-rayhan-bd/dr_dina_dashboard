import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

type FilterValue = string | number | undefined | null;

/**
 * Keeps list filters in the URL so a refresh (or a shared link) keeps them.
 * Returns the initial filter read from the URL once; call `useSyncFiltersToUrl`
 * with the live filter to write changes back.
 */
export function useInitialUrlFilters(keys: readonly string[]) {
  const [searchParams] = useSearchParams();
  const [initial] = useState(() => {
    const out: Record<string, string | number> = {};
    for (const key of keys) {
      const value = searchParams.get(key);
      if (value === null || value === "") continue;
      out[key] = key === "page" ? Math.max(1, Number(value) || 1) : value;
    }
    return out;
  });
  return initial;
}

export function useSyncFiltersToUrl(
  filter: Record<string, FilterValue>,
  keys: readonly string[],
) {
  const [, setSearchParams] = useSearchParams();
  const serialized = keys
    .map((key) => {
      const value = filter[key];
      if (value === undefined || value === null || value === "") return null;
      if (key === "page" && Number(value) === 1) return null; // page 1 is the default
      return [key, String(value)] as const;
    })
    .filter((entry): entry is readonly [string, string] => entry !== null);
  const query = new URLSearchParams(serialized.map(([k, v]) => [k, v])).toString();

  useEffect(() => {
    setSearchParams(new URLSearchParams(query), { replace: true });
  }, [query, setSearchParams]);
}
