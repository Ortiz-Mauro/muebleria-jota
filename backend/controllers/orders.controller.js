const ordersService = require("../services/orders.service");

async function crearPedido(req, res, next) {
  try {
    const pedido = await ordersService.createOrder(req.user.id, req.body);
    return res.status(201).json(pedido);
  } catch (error) {
    return next(error);
  }
}

async function obtenerMisPedidos(req, res, next) {
  try {
    const pedidos = await ordersService.getOrdersByUser(req.user.id);
    return res.status(200).json(pedidos);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  crearPedido,
  obtenerMisPedidos,
};
