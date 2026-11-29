const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const {
  crearPedido,
  obtenerMisPedidos,
} = require("../controllers/orders.controller");

const router = express.Router();

router.post("/", authMiddleware, crearPedido);
router.get("/mis-pedidos", authMiddleware, obtenerMisPedidos);

module.exports = router;