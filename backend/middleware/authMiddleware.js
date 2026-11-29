const jwt = require("jsonwebtoken");

// Read and validate JWT_SECRET at call time so missing config fails loudly with 500.
function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (typeof secret !== "string" || !secret.trim()) {
    const error = new Error("JWT_SECRET no está configurado");
    error.status = 500;
    throw error;
  }
  return secret;
}

function authMiddleware(req, res, next) {
  const authorization = req.get("Authorization");
  const match =
    typeof authorization === "string"
      ? authorization.trim().match(/^Bearer\s+(\S+)$/i)
      : null;

  if (!match) {
    return res.status(401).json({ error: "Se requiere un token Bearer" });
  }

  try {
    const secret = getJwtSecret();
    const decoded = jwt.verify(match[1], secret);

    if (!decoded || typeof decoded !== "object" || !decoded.id) {
      return res.status(401).json({ error: "Token inválido o expirado" });
    }

    req.user = { id: decoded.id, rol: decoded.rol };
    return next();
  } catch (error) {
    if (error.status === 500) {
      return next(error);
    }
    return res.status(401).json({ error: "Token inválido o expirado" });
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.rol !== "admin") {
    return res
      .status(403)
      .json({ error: "Acceso denegado: se requiere rol de administrador" });
  }
  return next();
}

authMiddleware.requireAdmin = requireAdmin;
authMiddleware.getJwtSecret = getJwtSecret;

module.exports = authMiddleware;
