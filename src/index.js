const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const pool = require("./db");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../public")));

const PORT = process.env.PORT || 5000;

function encodeCursor(cursorData) {
  return Buffer.from(JSON.stringify(cursorData)).toString("base64");
}

function decodeCursor(cursor) {
  try {
    return JSON.parse(Buffer.from(cursor, "base64").toString("utf8"));
  } catch {
    return null;
  }
}

app.get("/api", (req, res) => {
  res.json({
    message: "Product Browsing API is running",
    endpoints: {
      health: "/health",
      products: "/products?limit=50",
      category: "/products?category=electronics&limit=50",
    },
  });
});

app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch (error) {
    res.status(500).json({ status: "error", database: "not connected" });
  }
});

app.get("/categories", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT category, COUNT(*) AS count
      FROM products
      GROUP BY category
      ORDER BY category ASC
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Error fetching categories:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.get("/stats", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*) AS total_products,
        COUNT(DISTINCT category) AS total_categories,
        MIN(price) AS min_price,
        MAX(price) AS max_price
      FROM products
    `);

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Error fetching stats:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.get("/products", async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 50, 100);
    const category = req.query.category;
    const cursor = req.query.cursor ? decodeCursor(req.query.cursor) : null;

    let values = [];
    let whereConditions = [];

    if (category) {
      values.push(category);
      whereConditions.push(`category = $${values.length}`);
    }

    let snapshotCreatedAt;
    let snapshotId;

    if (!cursor) {
      const snapshotResult = await pool.query(`
        SELECT created_at, id
        FROM products
        ORDER BY created_at DESC, id DESC
        LIMIT 1
      `);

      if (snapshotResult.rows.length === 0) {
        return res.json({
          data: [],
          pagination: {
            limit,
            hasMore: false,
            nextCursor: null,
          },
        });
      }

      snapshotCreatedAt = snapshotResult.rows[0].created_at;
      snapshotId = snapshotResult.rows[0].id;

      values.push(snapshotCreatedAt);
      values.push(snapshotId);

      whereConditions.push(
        `(created_at, id) <= ($${values.length - 1}::timestamptz, $${values.length}::bigint)`
      );
    } else {
      snapshotCreatedAt = cursor.snapshot_created_at;
      snapshotId = cursor.snapshot_id;

      values.push(snapshotCreatedAt);
      values.push(snapshotId);

      whereConditions.push(
        `(created_at, id) <= ($${values.length - 1}::timestamptz, $${values.length}::bigint)`
      );

      values.push(cursor.last_created_at);
      values.push(cursor.last_id);

      whereConditions.push(
        `(created_at, id) < ($${values.length - 1}::timestamptz, $${values.length}::bigint)`
      );
    }

    const whereClause = `WHERE ${whereConditions.join(" AND ")}`;

    values.push(limit + 1);

    const query = `
      SELECT id, name, category, price, created_at, updated_at
      FROM products
      ${whereClause}
      ORDER BY created_at DESC, id DESC
      LIMIT $${values.length}
    `;

    const result = await pool.query(query, values);

    const products = result.rows.slice(0, limit);
    const hasMore = result.rows.length > limit;

    let nextCursor = null;

    if (hasMore && products.length > 0) {
      const lastProduct = products[products.length - 1];

      nextCursor = encodeCursor({
        snapshot_created_at: snapshotCreatedAt,
        snapshot_id: snapshotId,
        last_created_at: lastProduct.created_at,
        last_id: lastProduct.id,
      });
    }

    res.json({
      data: products,
      pagination: {
        limit,
        hasMore,
        nextCursor,
      },
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({
      message: "Internal server error",
    });
  }
});

app.post("/products", async (req, res) => {
  try {
    const { name, category, price } = req.body;

    if (!name || !category || !price) {
      return res.status(400).json({
        message: "name, category and price are required",
      });
    }

    const result = await pool.query(
      `
      INSERT INTO products (name, category, price, created_at, updated_at)
      VALUES ($1, $2, $3, NOW(), NOW())
      RETURNING *
      `,
      [name, category, price]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Error creating product:", error);
    res.status(500).json({
      message: "Internal server error",
    });
  }
});

app.patch("/products/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name, category, price } = req.body;

    const result = await pool.query(
      `
      UPDATE products
      SET
        name = COALESCE($1, name),
        category = COALESCE($2, category),
        price = COALESCE($3, price),
        updated_at = NOW()
      WHERE id = $4
      RETURNING *
      `,
      [name, category, price, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Error updating product:", error);
    res.status(500).json({
      message: "Internal server error",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});