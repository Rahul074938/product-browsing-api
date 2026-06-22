const pool = require("./db");

async function seedDatabase() {
  try {
    console.log("Creating products table...");

    await pool.query(`
      DROP TABLE IF EXISTS products;

      CREATE TABLE products (
        id BIGSERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        category VARCHAR(100) NOT NULL,
        price NUMERIC(10, 2) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    console.log("Inserting 200,000 products...");

    await pool.query(`
      INSERT INTO products (name, category, price, created_at, updated_at)
      SELECT
        'Product ' || gs AS name,
        CASE
          WHEN gs % 6 = 0 THEN 'electronics'
          WHEN gs % 6 = 1 THEN 'fashion'
          WHEN gs % 6 = 2 THEN 'books'
          WHEN gs % 6 = 3 THEN 'home'
          WHEN gs % 6 = 4 THEN 'sports'
          ELSE 'beauty'
        END AS category,
        ROUND((100 + RANDOM() * 9900)::numeric, 2) AS price,
        NOW() - (gs || ' seconds')::interval AS created_at,
        NOW() - (gs || ' seconds')::interval AS updated_at
      FROM generate_series(1, 200000) AS gs;
    `);

    console.log("Creating indexes...");

    await pool.query(`
      CREATE INDEX idx_products_created_id
      ON products (created_at DESC, id DESC);

      CREATE INDEX idx_products_category_created_id
      ON products (category, created_at DESC, id DESC);
    `);

    console.log("Seed completed successfully.");
    process.exit(0);
  } catch (error) {
    console.error("Seed failed:", error);
    process.exit(1);
  }
}

seedDatabase();