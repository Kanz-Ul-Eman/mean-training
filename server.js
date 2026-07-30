require("dotenv").config();
const express = require("express");
const pool = require("./db");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());

// 1. GET ALL PRODUCTS
app.get("/api/products", async (req, res) => {
  try {
    const [rows] = await pool.execute(
      "SELECT id, name, price, category, in_stock FROM products ORDER BY id"
    );

    // Map database column in_stock to API property inStock
    const formattedProducts = rows.map((product) => ({
      id: product.id,
      name: product.name,
      price: Number(product.price),
      category: product.category,
      inStock: Boolean(product.in_stock),
    }));

    res.status(200).json(formattedProducts);
  } catch (error) {
    console.error("Database operation failed:", error);
    res.status(500).json({ error: "Database error" });
  }
});

// 2. GET PRODUCT BY ID
app.get("/api/products/:id", async (req, res) => {
  try {
    const [rows] = await pool.execute(
      "SELECT id, name, price, category, in_stock FROM products WHERE id = ?",
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Product not found" });
    }

    const product = rows[0];
    res.status(200).json({
      id: product.id,
      name: product.name,
      price: Number(product.price),
      category: product.category,
      inStock: Boolean(product.in_stock),
    });
  } catch (error) {
    console.error("Database operation failed:", error);
    res.status(500).json({ error: "Database error" });
  }
});

// 3. CREATE PRODUCT
app.post("/api/products", async (req, res) => {
  try {
    const { name, price, category, inStock } = req.body;
    const dbInStock = inStock ?? true;

    const [result] = await pool.execute(
      "INSERT INTO products (name, price, category, in_stock) VALUES (?, ?, ?, ?)",
      [name, price, category, dbInStock]
    );

    res.status(201).json({
      id: result.insertId,
      name,
      price: Number(price),
      category,
      inStock: Boolean(dbInStock),
    });
  } catch (error) {
    console.error("Database operation failed:", error);
    res.status(500).json({ error: "Database error" });
  }
});

// 4. UPDATE PRODUCT
app.put("/api/products/:id", async (req, res) => {
  try {
    const productId = req.params.id;
    const allowedFields = ["name", "price", "category", "inStock"];
    const updates = [];
    const values = [];

    // Map allowed fields to safe database columns
    for (const key of Object.keys(req.body)) {
      if (allowedFields.includes(key)) {
        if (key === "inStock") {
          updates.push("in_stock = ?");
          values.push(req.body[key]);
        } else {
          updates.push(`${key} = ?`);
          values.push(req.body[key]);
        }
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: "No valid fields provided for update" });
    }

    // Add ID at the end of parameter array for WHERE clause
    values.push(productId);

    const query = `UPDATE products SET ${updates.join(", ")} WHERE id = ?`;
    const [result] = await pool.execute(query, values);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Product not found" });
    }

    // Return the updated row
    const [updatedRows] = await pool.execute(
      "SELECT id, name, price, category, in_stock FROM products WHERE id = ?",
      [productId]
    );

    const updatedProduct = updatedRows[0];
    res.status(200).json({
      id: updatedProduct.id,
      name: updatedProduct.name,
      price: Number(updatedProduct.price),
      category: updatedProduct.category,
      inStock: Boolean(updatedProduct.in_stock),
    });
  } catch (error) {
    console.error("Database operation failed:", error);
    res.status(500).json({ error: "Database error" });
  }
});

// 5. DELETE PRODUCT
app.delete("/api/products/:id", async (req, res) => {
  try {
    const [result] = await pool.execute("DELETE FROM products WHERE id = ?", [
      req.params.id,
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Product not found" });
    }

    res.status(204).send();
  } catch (error) {
    console.error("Database operation failed:", error);
    res.status(500).json({ error: "Database error" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});