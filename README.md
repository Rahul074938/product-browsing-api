# Product Browsing API

A small backend project to browse around 200,000 products with category filtering and fast pagination.

This project was built for a backend assignment where the main goal is to handle large product data correctly and efficiently.

## Project Overview

The application allows users to:

* Browse products newest first
* Filter products by category
* Paginate through products
* View product data through API endpoints
* Browse products using a simple frontend UI

The backend uses cursor-based pagination instead of offset pagination. This helps keep pagination fast and prevents duplicate or missing products when new products are added while a user is browsing.

## Tech Stack

* Node.js
* Express.js
* PostgreSQL
* Neon Database
* HTML
* CSS
* JavaScript

## Features

* 200,000 products generated using a seed script
* Fast product browsing
* Category-based filtering
* Cursor-based pagination
* Simple professional UI
* PostgreSQL indexes for better performance
* REST API endpoints

## Project Structure

```txt
product-browsing-api/
│
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
│
├── src/
│   ├── db.js
│   ├── index.js
│   └── seed.js
│
├── .env
├── .gitignore
├── package.json
└── README.md
```

## How to Run Locally

### 1. Install dependencies

```bash
npm install
```

### 2. Create `.env` file

Create a `.env` file in the root folder and add:

```env
DATABASE_URL=your_postgresql_database_url
PORT=5000
```

### 3. Generate 200,000 products

```bash
npm run seed
```

### 4. Start the server

```bash
npm start
```

For development mode:

```bash
npm run dev
```

### 5. Open in browser

```txt
http://localhost:5000
```

## API Endpoints

### Home UI

```txt
GET /
```

### Health Check

```txt
GET /health
```

### Get Products

```txt
GET /products?limit=50
```

### Filter Products by Category

```txt
GET /products?category=electronics&limit=50
```

### Get Next Page

```txt
GET /products?limit=50&cursor=NEXT_CURSOR
```

### Product Stats

```txt
GET /stats
```

### Product Categories

```txt
GET /categories
```

### Create Product

```txt
POST /products
```

Example body:

```json
{
  "name": "New Product",
  "category": "electronics",
  "price": 999.99
}
```

### Update Product

```txt
PATCH /products/:id
```

Example body:

```json
{
  "price": 799.99
}
```

## Pagination Approach

This project uses cursor-based pagination.

Products are sorted by:

```sql
created_at DESC, id DESC
```

The `id` field is used as a tie-breaker when multiple products have the same timestamp.

Cursor-based pagination is better than offset pagination because offset pagination can become slow on large datasets. It can also show duplicate records or skip records when new data is added while the user is browsing.

## Database Indexes

The project uses indexes to make browsing and filtering faster:

```sql
CREATE INDEX idx_products_created_id
ON products (created_at DESC, id DESC);

CREATE INDEX idx_products_category_created_id
ON products (category, created_at DESC, id DESC);
```

## Why I Chose This Approach

I chose Node.js, Express.js, and PostgreSQL because they are simple, reliable, and suitable for building fast backend APIs.

PostgreSQL is a good choice for this task because it supports indexing, large datasets, and efficient queries.

I used cursor-based pagination because the task requires fast pagination and correct results even when products are added or updated while browsing.

## What I Would Improve With More Time

* Add automated tests
* Add Swagger API documentation
* Add Docker setup
* Add authentication for admin actions
* Add rate limiting
* Improve UI design further
* Add performance testing using EXPLAIN ANALYZE

## AI Usage

I used AI to understand pagination edge cases, generate initial boilerplate, improve UI design, and prepare documentation.

I reviewed and understood the code myself, especially the cursor pagination logic, database indexes, and seed script.

