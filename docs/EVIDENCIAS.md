# Evidências do estudante

Nome: William Max dos S S Silva
Turma: DSM3
Data: 30/11/2026

## 1. API e CRUD
- Health Check: `GET http://localhost:3000/api/health` → HTTP 200 (`{"status":"ok","database":true}`).
- POST: `POST http://localhost:3000/api/products` → HTTP 201 Created (produto "Monitor 24", `_id: 6b0e0da16b91513da4f483d8`, vinculado à categoria Periféricos `6b0e0c22c58ef809d1d8e1a3`).
- GET por ID: `GET http://localhost:3000/api/products/6b0e0da16b91513da4f483d8` → HTTP 200 OK; ID com formato inválido (`6b0e0da16b91513da4f4838`) → HTTP 400 Bad Request (`"ID de produto inválido."`).
- PATCH: `PATCH http://localhost:3000/api/products/6b0e0da16b91513da4f483d8` com `{"preco": 950, "estoqueDelta": -2, "descricao": "Monitor atualizado"}` → HTTP 200 OK (`$set` atualizou `preco: 950` e `descricao`; `$inc` reduziu `estoque` de 10 para 8). Teste com `{"estoqueDelta": -999}` → HTTP 400 Bad Request (`"Operação não permitida: o estoque não pode ficar negativo."`).
- DELETE: `DELETE http://localhost:3000/api/products/6b0e0da16b91513da4f483d8` → HTTP 200 OK com `ativo: false` (desativação lógica preservando histórico).

## 2. Operadores
- Igualdade: `GET /api/products?ativo=true` → HTTP 200 OK (retornou apenas produtos ativos).
- Comparação/intervalo: `GET /api/products?estoqueMax=10` (`$lte`) → HTTP 200 OK (produtos com estoque <= 10); `GET /api/products?precoMin=100&precoMax=500` (`$gte`/`$lte`) → HTTP 200 OK (ex.: HD Externo 2TB a 480, Microfone USB a 350).
- Regex: `GET /api/products?termo=usb` → HTTP 200 OK (regex case-insensitive escapada com limite de 50 chars retornou Pen Drive 64GB, Microfone USB, etc.).
- Operadores lógicos: `GET /api/products?ativo=true&precoMin=100` (`$and`) → HTTP 200 OK; `GET /api/products?ativo=true&precoMin=100&modo=ou` (`$or`) → HTTP 200 OK.
- $exists: `GET /api/products?somenteComDescricao=true` → HTTP 200 OK (`descricao: { $exists: true, $nin: [null, ""] }`).

## 3. Paginação e aggregation
- Parâmetros de paginação testados: `GET /api/products?page=1&limit=2` → HTTP 200 OK (`page: 1`, `limit: 2`, `total: 17`, `totalPages: 9`); `GET /api/products?page=1&limit=100` → HTTP 200 OK com teto aplicado (`page: 1`, `limit: 50`, `total: 17`, `totalPages: 1`).
- Resultado do relatório por categoria: (aguardando implementação e teste do TODO 6)

## 4. Segurança e monitoramento
- Como as credenciais são protegidas: URI e variáveis ficam apenas no `.env` (listado no `.gitignore`, fora do Git); a URI nunca é logada ou retornada nas respostas; `error-handler.ts` oculta stack trace e detalhes internos em erros 500; `helmet` e `cors` ativos.
- Validações/filtros permitidos: whitelist explícita de campos em `createProduct`, `updateProduct` (`$set`/`$inc`) e `buildProductFilter` (`ativo`, `categoriaId`, `estoqueMax`, `precoMin`, `precoMax`, `termo`, `somenteComDescricao`, `modo`), rejeitando operadores arbitrários, tipos inválidos, `ObjectId` inválido e valores negativos.
- Explain: executionTimeMillis: (aguardando execução no mongosh)
- Explain: totalDocsExamined / totalKeysExamined: (aguardando execução no mongosh)

## 5. Backup e restauração
- Comando de backup: (aguardando execução)
- Comando de restauração: (aguardando execução)
- Como confirmou a restauração: (aguardando execução)
