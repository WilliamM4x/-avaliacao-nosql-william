import mongoose from 'mongoose';
import { Category } from '../models/category.model';
import { Product } from '../models/product.model';
import { HttpError } from '../utils/http-error';
import { parsePagination } from '../utils/pagination';
import { buildProductFilter } from '../utils/query-builders';

export { buildProductFilter };

export async function createProduct(data: Record<string, unknown>) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new HttpError(400, 'Corpo da requisição inválido.');
  }

  const nome = typeof data.nome === 'string' ? data.nome.trim() : '';
  if (nome.length < 2 || nome.length > 100) {
    throw new HttpError(400, 'Campo nome é obrigatório e deve ter entre 2 e 100 caracteres.');
  }

  if (typeof data.preco !== 'number' || !Number.isFinite(data.preco) || data.preco < 0) {
    throw new HttpError(400, 'Campo preco é obrigatório e não pode ser negativo.');
  }

  const estoque = data.estoque === undefined ? 0 : data.estoque;
  if (typeof estoque !== 'number' || !Number.isInteger(estoque) || estoque < 0) {
    throw new HttpError(400, 'Campo estoque deve ser um número inteiro não negativo.');
  }

  if (typeof data.categoriaId !== 'string' || !mongoose.Types.ObjectId.isValid(data.categoriaId)) {
    throw new HttpError(400, 'Campo categoriaId é obrigatório e deve ser um ObjectId válido.');
  }

  const categoryExists = await Category.exists({ _id: data.categoriaId });
  if (!categoryExists) {
    throw new HttpError(404, 'Categoria informada não encontrada.');
  }

  const payload: Record<string, unknown> = {
    nome,
    preco: data.preco,
    estoque,
    categoriaId: data.categoriaId,
  };

  if (data.descricao !== undefined) {
    if (typeof data.descricao !== 'string' || data.descricao.trim().length > 500) {
      throw new HttpError(400, 'Campo descricao deve ser texto com até 500 caracteres.');
    }
    payload.descricao = data.descricao.trim();
  }

  if (data.ativo !== undefined) {
    if (typeof data.ativo !== 'boolean') {
      throw new HttpError(400, 'Campo ativo deve ser booleano.');
    }
    payload.ativo = data.ativo;
  }

  if (data.tags !== undefined) {
    if (!Array.isArray(data.tags) || !data.tags.every((t) => typeof t === 'string')) {
      throw new HttpError(400, 'Campo tags deve ser um array de strings.');
    }
    payload.tags = data.tags.map((t) => t.trim()).filter(Boolean);
  }

  try {
    return await Product.create(payload);
  } catch (err) {
    if (err instanceof mongoose.Error.ValidationError) {
      throw new HttpError(400, err.message);
    }
    throw err;
  }
}

export async function getProductById(id: string) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new HttpError(400, 'ID de produto inválido.');
  }

  const product = await Product.findById(id);
  if (!product) {
    throw new HttpError(404, 'Produto não encontrado.');
  }

  return product;
}

export async function updateProduct(id: string, data: Record<string, unknown>) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new HttpError(400, 'ID de produto inválido.');
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new HttpError(400, 'Corpo da requisição inválido.');
  }

  if (data.estoque !== undefined && data.estoqueDelta !== undefined) {
    throw new HttpError(400, 'Informe estoque ou estoqueDelta, não ambos.');
  }

  const setFields: Record<string, unknown> = {};

  if (data.nome !== undefined) {
    if (typeof data.nome !== 'string') {
      throw new HttpError(400, 'Campo nome inválido.');
    }
    const nome = data.nome.trim();
    if (nome.length < 2 || nome.length > 100) {
      throw new HttpError(400, 'Campo nome deve ter entre 2 e 100 caracteres.');
    }
    setFields.nome = nome;
  }

  if (data.descricao !== undefined) {
    if (typeof data.descricao !== 'string' || data.descricao.trim().length > 500) {
      throw new HttpError(400, 'Campo descricao deve ser texto com até 500 caracteres.');
    }
    setFields.descricao = data.descricao.trim();
  }

  if (data.preco !== undefined) {
    if (typeof data.preco !== 'number' || !Number.isFinite(data.preco) || data.preco < 0) {
      throw new HttpError(400, 'Campo preco não pode ser negativo.');
    }
    setFields.preco = data.preco;
  }

  if (data.estoque !== undefined) {
    if (typeof data.estoque !== 'number' || !Number.isInteger(data.estoque) || data.estoque < 0) {
      throw new HttpError(400, 'Campo estoque deve ser um número inteiro não negativo.');
    }
    setFields.estoque = data.estoque;
  }

  if (data.ativo !== undefined) {
    if (typeof data.ativo !== 'boolean') {
      throw new HttpError(400, 'Campo ativo deve ser booleano.');
    }
    setFields.ativo = data.ativo;
  }

  if (data.categoriaId !== undefined) {
    if (typeof data.categoriaId !== 'string' || !mongoose.Types.ObjectId.isValid(data.categoriaId)) {
      throw new HttpError(400, 'Campo categoriaId inválido.');
    }
    const categoryExists = await Category.exists({ _id: data.categoriaId });
    if (!categoryExists) {
      throw new HttpError(404, 'Categoria informada não encontrada.');
    }
    setFields.categoriaId = data.categoriaId;
  }

  if (data.tags !== undefined) {
    if (!Array.isArray(data.tags) || !data.tags.every((t) => typeof t === 'string')) {
      throw new HttpError(400, 'Campo tags deve ser um array de strings.');
    }
    setFields.tags = data.tags.map((t) => t.trim()).filter(Boolean);
  }

  const updateOps: Record<string, Record<string, unknown>> = {};
  if (Object.keys(setFields).length > 0) {
    updateOps.$set = setFields;
  }

  let estoqueDelta: number | undefined;
  if (data.estoqueDelta !== undefined) {
    if (typeof data.estoqueDelta !== 'number' || !Number.isInteger(data.estoqueDelta)) {
      throw new HttpError(400, 'Campo estoqueDelta deve ser um número inteiro.');
    }
    estoqueDelta = data.estoqueDelta;
    updateOps.$inc = { estoque: estoqueDelta };
  }

  if (Object.keys(updateOps).length === 0) {
    throw new HttpError(400, 'Nenhum campo válido informado para atualização.');
  }

  try {
    if (estoqueDelta !== undefined && estoqueDelta < 0) {
      const updated = await Product.findOneAndUpdate(
        { _id: id, estoque: { $gte: Math.abs(estoqueDelta) } },
        updateOps,
        { new: true, runValidators: true },
      );

      if (!updated) {
        const exists = await Product.exists({ _id: id });
        if (!exists) {
          throw new HttpError(404, 'Produto não encontrado.');
        }
        throw new HttpError(400, 'Operação não permitida: o estoque não pode ficar negativo.');
      }

      return updated;
    }

    const updated = await Product.findByIdAndUpdate(id, updateOps, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      throw new HttpError(404, 'Produto não encontrado.');
    }

    return updated;
  } catch (err) {
    if (err instanceof mongoose.Error.ValidationError) {
      throw new HttpError(400, err.message);
    }
    throw err;
  }
}

export async function deleteProduct(id: string) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new HttpError(400, 'ID de produto inválido.');
  }

  const product = await Product.findByIdAndUpdate(
    id,
    { $set: { ativo: false } },
    { new: true },
  );

  if (!product) {
    throw new HttpError(404, 'Produto não encontrado.');
  }

  return product;
}

export async function listProducts(query: Record<string, unknown>) {
  const filter = buildProductFilter(query);
  const { page, limit, skip } = parsePagination(query.page, query.limit);

  const [items, total] = await Promise.all([
    Product.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limit);

  return { items, page, limit, total, totalPages };
}

export async function stockByCategory() {
  return Product.aggregate([
    { $match: { ativo: true } },
    {
      $group: {
        _id: '$categoriaId',
        quantidadeProdutos: { $sum: 1 },
        totalEstoque: { $sum: '$estoque' },
        valorTotalEstoque: { $sum: { $multiply: ['$preco', '$estoque'] } },
      },
    },
    {
      $lookup: {
        from: 'categories',
        localField: '_id',
        foreignField: '_id',
        as: 'categoria',
      },
    },
    {
      $unwind: {
        path: '$categoria',
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $project: {
        _id: 0,
        categoriaId: '$_id',
        categoriaNome: '$categoria.nome',
        quantidadeProdutos: 1,
        totalEstoque: 1,
        valorTotalEstoque: { $round: ['$valorTotalEstoque', 2] },
      },
    },
    { $sort: { valorTotalEstoque: -1, categoriaNome: 1 } },
  ]);
}
