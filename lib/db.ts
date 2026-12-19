import type { PrismaClient } from "@prisma/client";
import { randomUUID } from "crypto";

type Row = Record<string, unknown>;

interface RelationDef {
  kind: "one" | "many";
  targetModel: ModelName;
  localField: string;
  foreignField: string;
}

interface ModelDef {
  table: string;
  fields: Record<string, string>;
  hasCreatedAt?: boolean;
  hasUpdatedAt?: boolean;
  relations: Record<string, RelationDef>;
}

type ModelName =
  | "category"
  | "product"
  | "productImage"
  | "productFAQ"
  | "galleryImage"
  | "knowledgeArticle"
  | "knowledgeFAQ"
  | "companyProfile"
  | "user";

const MODELS: Record<ModelName, ModelDef> = {
  category: {
    table: "categories",
    hasCreatedAt: true,
    hasUpdatedAt: true,
    fields: {
      id: "id",
      name: "name",
      slug: "slug",
      description: "description",
      sortOrder: "sort_order",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
    relations: {
      products: {
        kind: "many",
        targetModel: "product",
        localField: "id",
        foreignField: "categoryId",
      },
    },
  },
  product: {
    table: "products",
    hasCreatedAt: true,
    hasUpdatedAt: true,
    fields: {
      id: "id",
      name: "name",
      slug: "slug",
      categoryId: "category_id",
      description: "description",
      overview: "overview",
      specs: "specs",
      features: "features",
      keyAdvantages: "key_advantages",
      applications: "applications",
      applicationsList: "applications_list",
      industries: "industries",
      material: "material",
      tolerance: "tolerance",
      surfaceFinish: "surface_finish",
      customization: "customization",
      availableSizes: "available_sizes",
      qualityNote: "quality_note",
      seoTitle: "seo_title",
      seoDescription: "seo_description",
      isPublished: "is_published",
      isFeatured: "is_featured",
      sortOrder: "sort_order",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
    relations: {
      category: {
        kind: "one",
        targetModel: "category",
        localField: "categoryId",
        foreignField: "id",
      },
      images: {
        kind: "many",
        targetModel: "productImage",
        localField: "id",
        foreignField: "productId",
      },
      faqs: {
        kind: "many",
        targetModel: "productFAQ",
        localField: "id",
        foreignField: "productId",
      },
    },
  },
  productImage: {
    table: "product_images",
    hasCreatedAt: true,
    fields: {
      id: "id",
      productId: "product_id",
      blobUrl: "blob_url",
      alt: "alt",
      caption: "caption",
      sortOrder: "sort_order",
      isPrimary: "is_primary",
      createdAt: "created_at",
    },
    relations: {
      product: {
        kind: "one",
        targetModel: "product",
        localField: "productId",
        foreignField: "id",
      },
    },
  },
  productFAQ: {
    table: "product_faqs",
    fields: {
      id: "id",
      productId: "product_id",
      question: "question",
      answer: "answer",
      sortOrder: "sort_order",
    },
    relations: {
      product: {
        kind: "one",
        targetModel: "product",
        localField: "productId",
        foreignField: "id",
      },
    },
  },
  galleryImage: {
    table: "gallery_images",
    hasCreatedAt: true,
    hasUpdatedAt: true,
    fields: {
      id: "id",
      blobUrl: "blob_url",
      title: "title",
      alt: "alt",
      caption: "caption",
      category: "category",
      sortOrder: "sort_order",
      isPublished: "is_published",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
    relations: {},
  },
  knowledgeArticle: {
    table: "knowledge_articles",
    hasCreatedAt: true,
    hasUpdatedAt: true,
    fields: {
      id: "id",
      slug: "slug",
      title: "title",
      excerpt: "excerpt",
      content: "content",
      coverBlobUrl: "cover_blob_url",
      category: "category",
      isPublished: "is_published",
      seoTitle: "seo_title",
      seoDescription: "seo_description",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
    relations: {
      faqs: {
        kind: "many",
        targetModel: "knowledgeFAQ",
        localField: "id",
        foreignField: "articleId",
      },
    },
  },
  knowledgeFAQ: {
    table: "knowledge_faqs",
    fields: {
      id: "id",
      articleId: "article_id",
      question: "question",
      answer: "answer",
      sortOrder: "sort_order",
    },
    relations: {
      article: {
        kind: "one",
        targetModel: "knowledgeArticle",
        localField: "articleId",
        foreignField: "id",
      },
    },
  },
  companyProfile: {
    table: "company_profiles",
    hasCreatedAt: true,
    hasUpdatedAt: true,
    fields: {
      id: "id",
      name: "name",
      description: "description",
      foundedYear: "founded_year",
      address: "address",
      geo: "geo",
      contact: "contact",
      capabilities: "capabilities",
      processes: "processes",
      industries: "industries",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
    relations: {},
  },
  user: {
    table: "users",
    hasCreatedAt: true,
    hasUpdatedAt: true,
    fields: {
      id: "id",
      email: "email",
      passwordHash: "password_hash",
      role: "role",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
    relations: {},
  },
};

function getRestConfig(): { url: string; key: string } {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!url || !key) {
    throw new Error("Environment variable not found: NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY.");
  }
  return { url, key };
}

function makeCuid(): string {
  return `c${randomUUID().replace(/-/g, "").slice(0, 24)}`;
}

const DATE_FIELDS = new Set(["createdAt", "updatedAt"]);

function fromDbRow(model: ModelName, dbRow: Row): Row {
  const def = MODELS[model];
  const out: Row = {};
  for (const [camel, col] of Object.entries(def.fields)) {
    if (col in dbRow) {
      const val = dbRow[col];
      out[camel] = DATE_FIELDS.has(camel) && typeof val === "string" ? new Date(val) : val;
    }
  }
  return out;
}

function toDbData(model: ModelName, data: Row): Row {
  const def = MODELS[model];
  const out: Row = {};
  for (const [camel, val] of Object.entries(data)) {
    if (val === undefined) continue;
    const col = def.fields[camel];
    if (!col) continue;
    out[col] = val instanceof Date ? val.toISOString() : val;
  }
  return out;
}

function formatPgLiteral(val: unknown): string {
  if (val === null || val === undefined) return "null";
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  const str = val instanceof Date ? val.toISOString() : String(val);
  if (/^[a-zA-Z0-9._:@+-]+$/.test(str)) return str;
  return `"${str.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

async function compileCondition(
  model: ModelName,
  cond: Row,
): Promise<{ empty: boolean; exprs: string[] }> {
  const def = MODELS[model];
  const exprs: string[] = [];

  for (const [key, val] of Object.entries(cond)) {
    if (val === undefined) continue;

    if (key === "AND" && Array.isArray(val)) {
      const subParts: string[] = [];
      for (const item of val as Row[]) {
        const res = await compileCondition(model, item);
        if (res.empty) return { empty: true, exprs: [] };
        subParts.push(...res.exprs);
      }
      exprs.push(...subParts);
      continue;
    }

    if (key === "OR" && Array.isArray(val)) {
      const orParts: string[] = [];
      for (const item of val as Row[]) {
        const res = await compileCondition(model, item);
        if (res.empty || res.exprs.length === 0) continue;
        if (res.exprs.length === 1) {
          orParts.push(res.exprs[0]);
        } else {
          orParts.push(`and(${res.exprs.join(",")})`);
        }
      }
      if (orParts.length === 0) return { empty: true, exprs: [] };
      exprs.push(`or(${orParts.join(",")})`);
      continue;
    }

    if (key === "NOT" && val && typeof val === "object" && !Array.isArray(val)) {
      const res = await compileCondition(model, val as Row);
      if (!res.empty && res.exprs.length > 0) {
        exprs.push(`not.and(${res.exprs.join(",")})`);
      }
      continue;
    }

    // Nested relation filter (e.g. product.where = { category: { slug: 'pins' } })
    const rel = def.relations[key];
    if (rel && val && typeof val === "object" && !Array.isArray(val)) {
      const matched = await restFindMany(rel.targetModel, {
        where: val as Row,
        select: { [rel.foreignField]: true },
      });
      const ids = Array.from(
        new Set(
          matched
            .map((r) => r[rel.foreignField])
            .filter((x): x is string => typeof x === "string" && x.length > 0),
        ),
      );
      if (ids.length === 0) return { empty: true, exprs: [] };
      const localCol = def.fields[rel.localField];
      exprs.push(`${localCol}.in.(${ids.map(formatPgLiteral).join(",")})`);
      continue;
    }

    const col = def.fields[key];
    if (!col) continue;

    if (val === null) {
      exprs.push(`${col}.is.null`);
    } else if (val && typeof val === "object" && !(val instanceof Date) && !Array.isArray(val)) {
      const opObj = val as Row;
      if ("in" in opObj && Array.isArray(opObj.in)) {
        if (opObj.in.length === 0) return { empty: true, exprs: [] };
        exprs.push(`${col}.in.(${opObj.in.map(formatPgLiteral).join(",")})`);
      }
      if ("notIn" in opObj && Array.isArray(opObj.notIn) && opObj.notIn.length > 0) {
        exprs.push(`${col}.not.in.(${opObj.notIn.map(formatPgLiteral).join(",")})`);
      }
      if ("contains" in opObj && typeof opObj.contains === "string") {
        const op = opObj.mode === "insensitive" ? "ilike" : "like";
        const escaped = opObj.contains.replace(/[%_*]/g, "\\$&");
        exprs.push(`${col}.${op}.${formatPgLiteral(`*${escaped}*`)}`);
      }
      if ("equals" in opObj) {
        if (opObj.equals === null) exprs.push(`${col}.is.null`);
        else exprs.push(`${col}.eq.${formatPgLiteral(opObj.equals)}`);
      }
      if ("not" in opObj) {
        if (opObj.not === null) exprs.push(`${col}.not.is.null`);
        else exprs.push(`${col}.neq.${formatPgLiteral(opObj.not)}`);
      }
    } else {
      exprs.push(`${col}.eq.${formatPgLiteral(val)}`);
    }
  }

  return { empty: false, exprs };
}

async function buildFilterParams(
  model: ModelName,
  where?: Row,
): Promise<{ empty: boolean; params: URLSearchParams }> {
  const params = new URLSearchParams();
  if (!where || Object.keys(where).length === 0) {
    return { empty: false, params };
  }
  const compiled = await compileCondition(model, where);
  if (compiled.empty) return { empty: true, params };

  if (
    compiled.exprs.length === 1 &&
    !compiled.exprs[0].startsWith("or(") &&
    !compiled.exprs[0].startsWith("and(") &&
    !compiled.exprs[0].startsWith("not.")
  ) {
    const firstDot = compiled.exprs[0].indexOf(".");
    const col = compiled.exprs[0].slice(0, firstDot);
    const pred = compiled.exprs[0].slice(firstDot + 1);
    params.append(col, pred);
  } else if (compiled.exprs.length === 1 && compiled.exprs[0].startsWith("not.and(")) {
    params.set("not.and", compiled.exprs[0].slice("not.and".length));
  } else if (compiled.exprs.length > 0) {
    params.set("and", `(${compiled.exprs.join(",")})`);
  }

  return { empty: false, params };
}

function buildOrderParam(model: ModelName, orderBy?: Row | Row[]): string | null {
  if (!orderBy) return null;
  const def = MODELS[model];
  const items = Array.isArray(orderBy) ? orderBy : [orderBy];
  const parts: string[] = [];
  for (const item of items) {
    for (const [k, dir] of Object.entries(item)) {
      const col = def.fields[k];
      if (!col) continue;
      parts.push(`${col}.${dir === "desc" ? "desc" : "asc"}`);
    }
  }
  return parts.length ? parts.join(",") : null;
}

function extractSelectAndRelations(
  model: ModelName,
  select?: Row,
  include?: Row,
): { selectStr: string; mergedInclude?: Row } {
  const def = MODELS[model];
  const mergedInclude: Row = { ...(include ?? {}) };
  let hasExtraInclude = Boolean(include && Object.keys(include).length > 0);

  if (!select) {
    return {
      selectStr: "*",
      mergedInclude: hasExtraInclude ? mergedInclude : undefined,
    };
  }

  const cols = new Set<string>();
  for (const [k, spec] of Object.entries(select)) {
    if (!spec) continue;
    const col = def.fields[k];
    if (col) {
      cols.add(col);
      continue;
    }
    if (k === "_count" || def.relations[k]) {
      mergedInclude[k] = spec;
      hasExtraInclude = true;
      const rel = def.relations[k];
      if (rel) {
        const localCol = def.fields[rel.localField];
        if (localCol) cols.add(localCol);
      }
    }
  }

  return {
    selectStr: cols.size ? Array.from(cols).join(",") : "*",
    mergedInclude: hasExtraInclude ? mergedInclude : undefined,
  };
}

async function resolveRelations(
  model: ModelName,
  rows: Row[],
  include?: Row,
): Promise<Row[]> {
  if (!include || rows.length === 0) return rows;
  const def = MODELS[model];

  await Promise.all(
    Object.entries(include).map(async ([relName, relSpec]) => {
      if (!relSpec) return;

      if (relName === "_count" && typeof relSpec === "object") {
        const countSelect = (relSpec as { select?: Record<string, boolean> }).select ?? {};
        for (const r of rows) {
          r._count = {};
        }
        await Promise.all(
          Object.entries(countSelect).map(async ([targetRel, enabled]) => {
            if (!enabled) return;
            const relDef = def.relations[targetRel];
            if (!relDef || relDef.kind !== "many") return;
            const parentIds = Array.from(
              new Set(rows.map((r) => r[relDef.localField]).filter((x): x is string => typeof x === "string")),
            );
            const counts = new Map<string, number>();
            if (parentIds.length > 0) {
              const children = await restFindMany(relDef.targetModel, {
                where: { [relDef.foreignField]: { in: parentIds } },
                select: { [relDef.foreignField]: true },
              });
              for (const c of children) {
                const key = String(c[relDef.foreignField] ?? "");
                counts.set(key, (counts.get(key) ?? 0) + 1);
              }
            }
            for (const r of rows) {
              (r._count as Record<string, number>)[targetRel] =
                counts.get(String(r[relDef.localField] ?? "")) ?? 0;
            }
          }),
        );
        return;
      }

      const relDef = def.relations[relName];
      if (!relDef) return;

      const ids = Array.from(
        new Set(
          rows
            .map((r) => r[relDef.localField])
            .filter((x): x is string => typeof x === "string" && x.length > 0),
        ),
      );
      if (ids.length === 0) {
        for (const r of rows) {
          r[relName] = relDef.kind === "many" ? [] : null;
        }
        return;
      }

      const subOpts = typeof relSpec === "object" ? (relSpec as Row) : {};
      const childOrder = subOpts.orderBy as Row | Row[] | undefined;
      let childSelect = subOpts.select as Row | undefined;
      if (childSelect && !(relDef.foreignField in childSelect)) {
        childSelect = { ...childSelect, [relDef.foreignField]: true };
      }

      const relatedRows = await restFindMany(relDef.targetModel, {
        where: { [relDef.foreignField]: { in: ids } },
        select: childSelect,
        orderBy: childOrder,
      });

      if (relDef.kind === "one") {
        const byKey = new Map<string, Row>();
        for (const rr of relatedRows) {
          byKey.set(String(rr[relDef.foreignField] ?? ""), rr);
        }
        for (const r of rows) {
          r[relName] = byKey.get(String(r[relDef.localField] ?? "")) ?? null;
        }
      } else {
        const byKey = new Map<string, Row[]>();
        for (const rr of relatedRows) {
          const k = String(rr[relDef.foreignField] ?? "");
          const list = byKey.get(k);
          if (list) list.push(rr);
          else byKey.set(k, [rr]);
        }
        for (const r of rows) {
          r[relName] = byKey.get(String(r[relDef.localField] ?? "")) ?? [];
        }
      }
    }),
  );

  return rows;
}

async function restFetch(pathWithQuery: string, init: RequestInit): Promise<Response> {
  const { url, key } = getRestConfig();
  const headers = new Headers(init.headers);
  headers.set("apikey", key);
  headers.set("Authorization", `Bearer ${key}`);
  const method = (init.method ?? "GET").toUpperCase();
  const res = await fetch(`${url}/rest/v1/${pathWithQuery}`, {
    ...init,
    headers,
    ...(method === "GET" ? {} : { cache: "no-store" }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Supabase REST error (${res.status}) on ${pathWithQuery}: ${text}`);
  }
  return res;
}

async function restFindMany(model: ModelName, args: Row = {}): Promise<Row[]> {
  const def = MODELS[model];
  const { empty, params } = await buildFilterParams(model, args.where as Row | undefined);
  if (empty) return [];

  const { selectStr, mergedInclude } = extractSelectAndRelations(
    model,
    args.select as Row | undefined,
    args.include as Row | undefined,
  );
  params.set("select", selectStr);
  const order = buildOrderParam(model, args.orderBy as Row | Row[] | undefined);
  if (order) params.set("order", order);
  if (typeof args.skip === "number" && args.skip > 0) params.set("offset", String(args.skip));
  if (typeof args.take === "number" && args.take >= 0) params.set("limit", String(args.take));

  const res = await restFetch(`${def.table}?${params.toString()}`, { method: "GET" });
  const rawRows = (await res.json()) as Row[];
  const rows = Array.isArray(rawRows) ? rawRows.map((r) => fromDbRow(model, r)) : [];
  return resolveRelations(model, rows, mergedInclude);
}

async function restCount(model: ModelName, args: Row = {}): Promise<number> {
  const def = MODELS[model];
  const { empty, params } = await buildFilterParams(model, args.where as Row | undefined);
  if (empty) return 0;

  params.set("select", "id");
  const res = await restFetch(`${def.table}?${params.toString()}`, {
    method: "HEAD",
    headers: { Prefer: "count=exact" },
  });
  const range = res.headers.get("content-range") ?? "";
  const slashIdx = range.lastIndexOf("/");
  if (slashIdx >= 0) {
    const countStr = range.slice(slashIdx + 1);
    const n = parseInt(countStr, 10);
    if (Number.isFinite(n)) return n;
  }
  return 0;
}

async function restCreate(model: ModelName, args: Row): Promise<Row> {
  const def = MODELS[model];
  const rawData = { ...((args.data as Row) ?? {}) };
  const nestedCreates: Array<{ rel: RelationDef; items: Row[] }> = [];

  for (const [key, val] of Object.entries(rawData)) {
    const rel = def.relations[key];
    if (rel && rel.kind === "many" && val && typeof val === "object" && "create" in (val as Row)) {
      const createSpec = (val as { create?: Row | Row[] }).create;
      if (createSpec) {
        nestedCreates.push({
          rel,
          items: Array.isArray(createSpec) ? createSpec : [createSpec],
        });
      }
      delete rawData[key];
    }
  }

  const now = new Date().toISOString();
  if (!rawData.id) rawData.id = makeCuid();
  if (def.hasCreatedAt && !rawData.createdAt) rawData.createdAt = now;
  if (def.hasUpdatedAt && !rawData.updatedAt) rawData.updatedAt = now;

  const payload = toDbData(model, rawData);
  const res = await restFetch(def.table, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(payload),
  });
  const createdArr = (await res.json()) as Row[];
  const created = fromDbRow(model, createdArr[0] ?? payload);

  for (const { rel, items } of nestedCreates) {
    for (const item of items) {
      await restCreate(rel.targetModel, {
        data: { ...item, [rel.foreignField]: created[rel.localField] },
      });
    }
  }

  if (args.include) {
    await resolveRelations(model, [created], args.include as Row);
  }
  return created;
}

async function restUpdate(model: ModelName, args: Row): Promise<Row> {
  const def = MODELS[model];
  const { empty, params } = await buildFilterParams(model, args.where as Row | undefined);
  if (empty) throw new Error(`${model} record not found for update`);

  const rawData = { ...((args.data as Row) ?? {}) };
  const nestedOps: Array<{ rel: RelationDef; spec: Row }> = [];

  for (const [key, val] of Object.entries(rawData)) {
    const rel = def.relations[key];
    if (rel && rel.kind === "many" && val && typeof val === "object") {
      nestedOps.push({ rel, spec: val as Row });
      delete rawData[key];
    }
  }

  if (def.hasUpdatedAt) rawData.updatedAt = new Date().toISOString();
  const payload = toDbData(model, rawData);

  const res = await restFetch(`${def.table}?${params.toString()}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(payload),
  });
  const updatedArr = (await res.json()) as Row[];
  if (!Array.isArray(updatedArr) || updatedArr.length === 0) {
    throw new Error(`${model} record not found for update`);
  }
  const updated = fromDbRow(model, updatedArr[0]);

  for (const { rel, spec } of nestedOps) {
    if ("deleteMany" in spec) {
      await restDeleteMany(rel.targetModel, {
        where: {
          ...((spec.deleteMany as Row) ?? {}),
          [rel.foreignField]: updated[rel.localField],
        },
      });
    }
    if ("create" in spec && spec.create) {
      const items = Array.isArray(spec.create) ? (spec.create as Row[]) : [spec.create as Row];
      for (const item of items) {
        await restCreate(rel.targetModel, {
          data: { ...item, [rel.foreignField]: updated[rel.localField] },
        });
      }
    }
  }

  if (args.include) {
    await resolveRelations(model, [updated], args.include as Row);
  }
  return updated;
}

async function restUpdateMany(model: ModelName, args: Row): Promise<{ count: number }> {
  const def = MODELS[model];
  const { empty, params } = await buildFilterParams(model, args.where as Row | undefined);
  if (empty) return { count: 0 };

  const rawData = { ...((args.data as Row) ?? {}) };
  if (def.hasUpdatedAt) rawData.updatedAt = new Date().toISOString();
  const payload = toDbData(model, rawData);

  const res = await restFetch(`${def.table}?${params.toString()}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(payload),
  });
  const rows = (await res.json()) as Row[];
  return { count: Array.isArray(rows) ? rows.length : 0 };
}

async function restDelete(model: ModelName, args: Row): Promise<Row> {
  const def = MODELS[model];
  const { empty, params } = await buildFilterParams(model, args.where as Row | undefined);
  if (empty) throw new Error(`${model} record not found for delete`);

  const res = await restFetch(`${def.table}?${params.toString()}`, {
    method: "DELETE",
    headers: { Prefer: "return=representation" },
  });
  const rows = (await res.json()) as Row[];
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error(`${model} record not found for delete`);
  }
  return fromDbRow(model, rows[0]);
}

async function restDeleteMany(model: ModelName, args: Row = {}): Promise<{ count: number }> {
  const def = MODELS[model];
  const { empty, params } = await buildFilterParams(model, args.where as Row | undefined);
  if (empty) return { count: 0 };

  const res = await restFetch(`${def.table}?${params.toString()}`, {
    method: "DELETE",
    headers: { Prefer: "return=representation" },
  });
  const rows = (await res.json()) as Row[];
  return { count: Array.isArray(rows) ? rows.length : 0 };
}

function createModelDelegate(model: ModelName) {
  return {
    findMany: (args?: Row) => restFindMany(model, args),
    findUnique: async (args: Row) => {
      const rows = await restFindMany(model, { ...args, take: 1 });
      return rows[0] ?? null;
    },
    findFirst: async (args?: Row) => {
      const rows = await restFindMany(model, { ...(args ?? {}), take: 1 });
      return rows[0] ?? null;
    },
    count: (args?: Row) => restCount(model, args),
    create: (args: Row) => restCreate(model, args),
    update: (args: Row) => restUpdate(model, args),
    updateMany: (args: Row) => restUpdateMany(model, args),
    delete: (args: Row) => restDelete(model, args),
    deleteMany: (args?: Row) => restDeleteMany(model, args),
  };
}

const clientImpl: Record<string, unknown> = {
  $transaction: async (
    arg: Promise<unknown>[] | ((tx: PrismaClient) => Promise<unknown>),
  ) => {
    if (Array.isArray(arg)) {
      return Promise.all(arg);
    }
    return arg(prisma);
  },
  $disconnect: async () => undefined,
};

for (const modelName of Object.keys(MODELS) as ModelName[]) {
  clientImpl[modelName] = createModelDelegate(modelName);
}

/**
 * Zero-WASM Supabase PostgREST client implementing the PrismaClient surface used across the app.
 * Uses HTTPS `fetch` with NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY — ideal for
 * Cloudflare Workers Free Tier (<3 MiB bundle, zero TCP socket pooling issues, no DATABASE_URL needed).
 */
export const prisma = clientImpl as unknown as PrismaClient;
export const db = prisma;
export default prisma;
