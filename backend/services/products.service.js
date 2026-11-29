const Product = require("../models/Product");

const ALLOWED_PRODUCT_FIELDS = [
  "nombre",
  "descripcion",
  "precio",
  "stock",
  "imagenUrl",
  "categoria",
  "destacado",
  "alt",
];

function pickProductFields(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    const error = new Error("Datos de producto inválidos");
    error.status = 400;
    throw error;
  }

  const sanitized = {};
  for (const field of ALLOWED_PRODUCT_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(data, field)) {
      sanitized[field] = data[field];
    }
  }
  return sanitized;
}

async function getAllProducts({ categoria, destacado } = {}) {
  const filter = {};

  if (categoria) {
    filter.categoria = categoria;
  }

  if (typeof destacado === "boolean") {
    filter.destacado = destacado;
  }

  return await Product.find(filter).sort({ createdAt: -1 });
}

async function getProductById(id) {
  return await Product.findById(id);
}

async function createProduct(productData) {
  return await Product.create(pickProductFields(productData));
}

async function updateProduct(id, updateData) {
  return await Product.findByIdAndUpdate(id, pickProductFields(updateData), {
    returnDocument: "after",
    runValidators: true,
  });
}

async function deleteProduct(id) {
  return await Product.findByIdAndDelete(id);
}

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
