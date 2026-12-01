import mongoose, { FilterQuery } from 'mongoose';
import { HttpError } from './http-error';

const MAX_REGEX_TERM_LENGTH = 50;

function readStringParam(value: unknown, name: string): string | undefined {
  if (value === undefined || value === '') return undefined;
  if (typeof value !== 'string') {
    throw new HttpError(400, `Parâmetro ${name} inválido.`);
  }
  return value.trim();
}

function readBooleanParam(value: unknown, name: string): boolean | undefined {
  const raw = readStringParam(value, name);
  if (raw === undefined) return undefined;
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  throw new HttpError(400, `Parâmetro ${name} deve ser true ou false.`);
}

function readNumberParam(value: unknown, name: string): number | undefined {
  const raw = readStringParam(value, name);
  if (raw === undefined) return undefined;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new HttpError(400, `Parâmetro ${name} deve ser um número não negativo.`);
  }
  return parsed;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function buildProductFilter(query: Record<string, unknown>): FilterQuery<unknown> {
  const conditions: FilterQuery<unknown>[] = [];

  const ativo = readBooleanParam(query.ativo, 'ativo');
  if (ativo !== undefined) {
    conditions.push({ ativo });
  }

  const categoriaId = readStringParam(query.categoriaId, 'categoriaId');
  if (categoriaId !== undefined) {
    if (!mongoose.Types.ObjectId.isValid(categoriaId)) {
      throw new HttpError(400, 'Parâmetro categoriaId inválido.');
    }
    conditions.push({ categoriaId });
  }

  const estoqueMax = readNumberParam(query.estoqueMax, 'estoqueMax');
  if (estoqueMax !== undefined) {
    conditions.push({ estoque: { $lte: estoqueMax } });
  }

  const precoMin = readNumberParam(query.precoMin, 'precoMin');
  const precoMax = readNumberParam(query.precoMax, 'precoMax');
  if (precoMin !== undefined && precoMax !== undefined && precoMin > precoMax) {
    throw new HttpError(400, 'precoMin não pode ser maior que precoMax.');
  }
  if (precoMin !== undefined || precoMax !== undefined) {
    const priceRange: Record<string, number> = {};
    if (precoMin !== undefined) priceRange.$gte = precoMin;
    if (precoMax !== undefined) priceRange.$lte = precoMax;
    conditions.push({ preco: priceRange });
  }

  const termo = readStringParam(query.termo, 'termo');
  if (termo !== undefined) {
    if (termo.length > MAX_REGEX_TERM_LENGTH) {
      throw new HttpError(400, `Parâmetro termo deve ter no máximo ${MAX_REGEX_TERM_LENGTH} caracteres.`);
    }
    const regex = new RegExp(escapeRegex(termo), 'i');
    conditions.push({
      $or: [{ nome: regex }, { descricao: regex }, { tags: regex }],
    });
  }

  const somenteComDescricao = readBooleanParam(query.somenteComDescricao, 'somenteComDescricao');
  if (somenteComDescricao !== undefined) {
    conditions.push(
      somenteComDescricao
        ? { descricao: { $exists: true, $nin: [null, ''] } }
        : { descricao: { $exists: false } },
    );
  }

  const modo = readStringParam(query.modo, 'modo')?.toLowerCase();
  if (modo !== undefined && modo !== 'e' && modo !== 'and' && modo !== 'ou' && modo !== 'or') {
    throw new HttpError(400, 'Parâmetro modo inválido. Use e/and ou ou/or.');
  }

  if (conditions.length === 0) return {};
  if (conditions.length === 1) return conditions[0];

  const operator = modo === 'ou' || modo === 'or' ? '$or' : '$and';
  return { [operator]: conditions };
}
