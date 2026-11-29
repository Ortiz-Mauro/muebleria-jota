const Order = require("../models/Order");

async function crearPedido(req, res, next) {
  try {
    if (!Array.isArray(req.body.items) || req.body.items.length === 0) {
      return res.status(400).json({ error: "El pedido debe incluir items" });
    }

    const pedido = await Order.create({
      ...req.body,
      usuario: req.user.id,
    });

    res.status(201).json(pedido);
  } catch (error) {
    next(error);
  }
}

async function obtenerMisPedidos(req, res, next) {
  try {
    const pedidos = await Order.find({ usuario: req.user.id }).sort({
      createdAt: -1,
    });

    res.status(200).json(pedidos);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  crearPedido,
  obtenerMisPedidos,
};
