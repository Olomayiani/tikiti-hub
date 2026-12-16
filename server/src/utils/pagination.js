import { ValidationError } from './errors.js';

export function parsePagination(query = {}, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const parse = (value, fallback, field, ceiling = Number.MAX_SAFE_INTEGER) => {
    if (value === undefined || value === null || value === '') return fallback;
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed) || parsed < 1) {
      throw new ValidationError(`${field} must be a positive whole number`);
    }
    return Math.min(parsed, ceiling);
  };

  return {
    page: parse(query.page, 1, 'page'),
    limit: parse(query.limit, defaultLimit, 'limit', maxLimit),
  };
}
