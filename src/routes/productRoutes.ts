import { Router, Request, Response } from "express";
import { DEFAULT_PRODUCTS, DEFAULT_CATEGORIES, ProductItem } from "../data/defaultData.js";
import {
  listCollection,
  getDocument,
  upsertDocument,
  deleteDocument
} from "../config/database.js";
import { requireAdmin, AuthenticatedRequest } from "../middleware/auth.js";

export const productRouter = Router();

export async function getMergedProducts(): Promise<{ products: ProductItem[]; source: string }> {
  const { docs, source } = await listCollection("products", 500);
  if (docs.length > 0) {
    return { products: docs as ProductItem[], source };
  }
  return { products: [...DEFAULT_PRODUCTS], source: "catalog-fallback" };
}

// GET /api/products/categories/all (also exposed at /api/categories)
export async function handleListCategories(_req: Request, res: Response) {
  res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
  const { products, source } = await getMergedProducts();
  const visible = products.filter(p => !p.isDeleted && p.status !== "rejected" && p.status !== "pending");

  const counts = new Map<string, number>();
  visible.forEach(p => {
    const cat = (p.category || "").trim();
    if (cat) counts.set(cat, (counts.get(cat) || 0) + 1);
  });

  const categories = DEFAULT_CATEGORIES.map(name => ({
    name,
    count: name === "All" ? visible.length : (counts.get(name) || 0)
  }));

  counts.forEach((count, name) => {
    if (!DEFAULT_CATEGORIES.includes(name)) {
      categories.push({ name, count });
    }
  });

  return res.json({
    success: true,
    source,
    totalCategories: categories.length,
    data: categories
  });
}

productRouter.get("/categories/all", handleListCategories);

// GET /api/products - list all products with optional filtering & pagination
productRouter.get("/", async (req: Request, res: Response) => {
  try {
    if (req.query.includeAll !== "true") {
      res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
    }
    const { products, source } = await getMergedProducts();
    const { category, brand, search, minPrice, maxPrice, sort, limit, offset, includeAll } = req.query;

    let result = products.filter(p => {
      if (p.isDeleted === true && includeAll !== "true") return false;
      if (includeAll === "true") return true;
      return !p.status || p.status === "approved";
    });

    if (category && typeof category === "string" && category !== "All") {
      const catLower = category.toLowerCase();
      result = result.filter(p => (p.category || "").toLowerCase().includes(catLower));
    }

    if (brand && typeof brand === "string") {
      const bLower = brand.toLowerCase();
      result = result.filter(p => (p.brand || "").toLowerCase().includes(bLower));
    }

    if (search && typeof search === "string") {
      const sLower = search.toLowerCase().trim();
      result = result.filter(p =>
        p.name.toLowerCase().includes(sLower) ||
        (p.description && p.description.toLowerCase().includes(sLower)) ||
        (p.category && p.category.toLowerCase().includes(sLower)) ||
        (p.brand && p.brand.toLowerCase().includes(sLower))
      );
    }

    if (minPrice !== undefined) {
      const min = Number(minPrice);
      if (!isNaN(min)) result = result.filter(p => p.price >= min);
    }

    if (maxPrice !== undefined) {
      const max = Number(maxPrice);
      if (!isNaN(max)) result = result.filter(p => p.price <= max);
    }

    if (sort === "price-low") {
      result.sort((a, b) => a.price - b.price);
    } else if (sort === "price-high") {
      result.sort((a, b) => b.price - a.price);
    } else if (sort === "rating") {
      result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else {
      result.sort((a, b) => (b.isSponsored ? 1 : 0) - (a.isSponsored ? 1 : 0));
    }

    const total = result.length;
    const start = offset ? Math.max(0, Number(offset)) : 0;
    const count = limit ? Math.max(1, Number(limit)) : result.length;
    const paginated = result.slice(start, start + count);

    return res.json({
      success: true,
      source,
      total,
      count: paginated.length,
      data: paginated
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/products/:id - get single product
productRouter.get("/:id", async (req: Request, res: Response) => {
  res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
  const { id } = req.params;
  const { data, source } = await getDocument("products", id);
  if (data) {
    return res.json({ success: true, source, data });
  }

  const found = DEFAULT_PRODUCTS.find(p => String(p.id) === String(id));
  if (!found) {
    return res.status(404).json({ success: false, error: "Product not found" });
  }

  return res.json({ success: true, source: "catalog-fallback", data: found });
});

// POST /api/products - create new product (Admin required)
productRouter.post("/", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = req.body || {};
    if (!body.name || body.price === undefined || !body.category) {
      return res.status(400).json({ success: false, error: "Name, price, and category are required." });
    }

    const newId = body.id ? String(body.id) : `prod_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newProduct: ProductItem = {
      ...body,
      id: newId,
      name: String(body.name),
      price: Math.round(Number(body.price)),
      ...(body.originalPrice ? { originalPrice: Math.round(Number(body.originalPrice)) } : {}),
      category: String(body.category),
      stock: body.stock !== undefined ? Number(body.stock) : 50,
      image: body.image || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80",
      description: body.description || "",
      brand: body.brand || "Zentro Originals",
      details: body.details || "",
      variants: body.variants || {},
      status: body.status || "approved",
      createdAt: body.createdAt || new Date().toISOString()
    };

    await upsertDocument("products", newId, newProduct);
    return res.status(201).json({ success: true, data: newProduct });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/products/:id - update product (Admin required)
productRouter.put("/:id", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const updates = { ...(req.body || {}), updatedAt: new Date().toISOString() };
    const { doc } = await upsertDocument("products", id, updates);
    return res.json({ success: true, message: "Product updated successfully", data: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/products/:id - delete product (Admin required)
productRouter.delete("/:id", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    await deleteDocument("products", id);
    return res.json({ success: true, message: "Product deleted successfully" });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});
