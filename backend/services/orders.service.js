const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");

function createHttpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function parseOrderItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw createHttpError(400, "El pedido debe incluir items");
  }

  const quantityByProductId = new Map();

  for (const item of rawItems) {
    if (!isPlainObject(item)) {
      throw createHttpError(400, "Cada item del pedido debe ser un objeto válido");
    }

    const rawProductId = item.producto || item.productoId;
    const productId =
      typeof rawProductId === "string" ? rawProductId.trim().toLowerCase() : "";

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      throw createHttpError(400, "ID de producto inválido en el pedido");
    }

    if (!Number.isInteger(item.cantidad) || item.cantidad < 1) {
      throw createHttpError(
        400,
        "La cantidad debe ser un entero mayor o igual a 1"
      );
    }

    quantityByProductId.set(
      productId,
      (quantityByProductId.get(productId) || 0) + item.cantidad
    );
  }

  return quantityByProductId;
}

async function rollbackStock(decrementedItems) {
  for (const { productId, cantidad } of decrementedItems) {
    try {
      await Product.updateOne(
        { _id: productId },
        { $inc: { stock: cantidad } }
      );
    } catch (rollbackError) {
      console.error(
        `Error al revertir stock del producto ${productId}:`,
        rollbackError.message
      );
    }
  }
}

async function createOrder(userId, body) {
  if (!isPlainObject(body)) {
    throw createHttpError(400, "Datos del pedido inválidos");
  }

  const quantityByProductId = parseOrderItems(body.items);
  const productIds = Array.from(quantityByProductId.keys());

  const products = await Product.find({ _id: { $in: productIds } });
  const productById = new Map(
    products.map((product) => [product._id.toString().toLowerCase(), product])
  );

  for (const productId of productIds) {
    if (!productById.has(productId)) {
      throw createHttpError(404, "Producto no encontrado");
    }
  }

  const decrementedItems = [];
  const orderItems = [];
  let total = 0;

  try {
    for (const [productId, cantidad] of quantityByProductId.entries()) {
      const expectedProduct = productById.get(productId);
      const updatedProduct = await Product.findOneAndUpdate(
        { _id: productId, stock: { $gte: cantidad } },
        { $inc: { stock: -cantidad } },
        { returnDocument: "after" }
      );

      if (!updatedProduct) {
        throw createHttpError(
          409,
          `Stock insuficiente para ${expectedProduct.nombre}`
        );
      }

      decrementedItems.push({ productId, cantidad });
      orderItems.push({
        producto: updatedProduct._id,
        nombre: updatedProduct.nombre,
        precio: updatedProduct.precio,
        cantidad,
      });
      total += updatedProduct.precio * cantidad;
    }

    return await Order.create({
      usuario: userId,
      items: orderItems,
      total,
      estado: "pendiente",
    });
  } catch (error) {
    await rollbackStock(decrementedItems);
    throw error;
  }
}

async function getOrdersByUser(userId) {
  return await Order.find({ usuario: userId }).sort({ createdAt: -1 });
}

module.exports = {
  createOrder,
  getOrdersByUser,
};
