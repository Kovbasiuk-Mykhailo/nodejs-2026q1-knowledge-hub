export interface ListQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  order?: 'asc' | 'desc';
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export function applyListQuery<T>(
  items: T[],
  query: ListQuery,
): T[] | PaginatedResult<T> {
  const { page, limit, sortBy, order = 'asc' } = query;

  const result = [...items];

  if (sortBy) {
    result.sort((a, b) => {
      const aVal = (a as Record<string, unknown>)[sortBy];
      const bVal = (b as Record<string, unknown>)[sortBy];
      if (aVal === undefined || bVal === undefined) return 0;
      if (aVal < bVal) return order === 'asc' ? -1 : 1;
      if (aVal > bVal) return order === 'asc' ? 1 : -1;
      return 0;
    });
  }

  if (page !== undefined || limit !== undefined) {
    const p = page ?? 1;
    const l = limit ?? 10;
    const start = (p - 1) * l;
    return {
      data: result.slice(start, start + l),
      total: items.length,
      page: p,
      limit: l,
    };
  }

  return result;
}
