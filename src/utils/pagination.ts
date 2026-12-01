import { HttpError } from './http-error';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

function parsePositiveInt(value: unknown, fallback: number, name: string): number {
  if (value === undefined || value === '') return fallback;
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new HttpError(400, `Parâmetro ${name} inválido.`);
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new HttpError(400, `Parâmetro ${name} deve ser um número inteiro maior ou igual a 1.`);
  }
  return parsed;
}

export function parsePagination(pageParam?: unknown, limitParam?: unknown) {
  const page = parsePositiveInt(pageParam, DEFAULT_PAGE, 'page');
  const requestedLimit = parsePositiveInt(limitParam, DEFAULT_LIMIT, 'limit');
  const limit = Math.min(requestedLimit, MAX_LIMIT);
  const skip = (page - 1) * limit;

  return { page, limit, skip };
}
