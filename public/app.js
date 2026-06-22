const productTable = document.getElementById("productTable");
const statusPill = document.getElementById("statusPill");
const nextBtn = document.getElementById("nextBtn");
const prevBtn = document.getElementById("prevBtn");
const pageInfo = document.getElementById("pageInfo");

let currentCategory = "";
let currentCursor = null;
let nextCursor = null;
let cursorHistory = [];
let currentPage = 1;

function formatPrice(price) {
  return `₹${Number(price).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function setStatus(text, type = "success") {
  statusPill.textContent = text;

  if (type === "loading") {
    statusPill.style.background = "#fef3c7";
    statusPill.style.color = "#92400e";
  } else if (type === "error") {
    statusPill.style.background = "#fee2e2";
    statusPill.style.color = "#991b1b";
  } else {
    statusPill.style.background = "#dcfce7";
    statusPill.style.color = "#166534";
  }
}

async function loadStats() {
  try {
    const response = await fetch("/stats");
    const stats = await response.json();

    document.getElementById("totalProducts").textContent =
      Number(stats.total_products).toLocaleString("en-IN");

    document.getElementById("totalCategories").textContent =
      stats.total_categories;

    document.getElementById("minPrice").textContent =
      formatPrice(stats.min_price);

    document.getElementById("maxPrice").textContent =
      formatPrice(stats.max_price);
  } catch (error) {
    console.error("Stats loading failed:", error);
  }
}

async function loadProducts(cursor = null) {
  try {
    setStatus("Loading...", "loading");

    const params = new URLSearchParams();
    params.set("limit", "50");

    if (currentCategory) {
      params.set("category", currentCategory);
    }

    if (cursor) {
      params.set("cursor", cursor);
    }

    const response = await fetch(`/products?${params.toString()}`);
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Failed to load products");
    }

    renderProducts(result.data);

    nextCursor = result.pagination.nextCursor;

    nextBtn.disabled = !result.pagination.hasMore;
    prevBtn.disabled = cursorHistory.length === 0;

    pageInfo.textContent = `Page ${currentPage}`;
    setStatus(`${result.data.length} products loaded`);
  } catch (error) {
    console.error(error);
    productTable.innerHTML = `
      <tr>
        <td colspan="5" class="empty">Failed to load products</td>
      </tr>
    `;
    setStatus("Error", "error");
  }
}

function renderProducts(products) {
  if (!products || products.length === 0) {
    productTable.innerHTML = `
      <tr>
        <td colspan="5" class="empty">No products found</td>
      </tr>
    `;
    return;
  }

  productTable.innerHTML = products
    .map(
      (product) => `
        <tr>
          <td>#${product.id}</td>
          <td class="product-name">${product.name}</td>
          <td>
            <span class="category-badge">${product.category}</span>
          </td>
          <td class="price">${formatPrice(product.price)}</td>
          <td>${formatDate(product.created_at)}</td>
        </tr>
      `
    )
    .join("");
}

document.querySelectorAll(".filter-btn").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.classList.remove("active");
    });

    button.classList.add("active");

    currentCategory = button.dataset.category;
    currentCursor = null;
    nextCursor = null;
    cursorHistory = [];
    currentPage = 1;

    loadProducts();
  });
});

nextBtn.addEventListener("click", () => {
  if (!nextCursor) return;

  cursorHistory.push(currentCursor);
  currentCursor = nextCursor;
  currentPage++;

  loadProducts(currentCursor);
});

prevBtn.addEventListener("click", () => {
  if (cursorHistory.length === 0) return;

  currentCursor = cursorHistory.pop();
  currentPage--;

  loadProducts(currentCursor);
});

loadStats();
loadProducts();