const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const {
  registro,
  login,
  perfil,
} = require("../controllers/auth.controller");

const router = express.Router();

router.post("/registro", registro);
router.post("/login", login);
router.get("/perfil", authMiddleware, perfil);

module.exports = router;
