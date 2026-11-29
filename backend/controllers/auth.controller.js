const jwt = require("jsonwebtoken");
const User = require("../models/User");

function createToken(user) {
  return jwt.sign(
    { id: user._id.toString(), rol: user.rol },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function publicUser(user) {
  return {
    id: user._id.toString(),
    nombre: user.nombre,
    email: user.email,
    rol: user.rol,
  };
}

async function registro(req, res, next) {
  try {
    const email = req.body.email.trim().toLowerCase();
    const usuarioExistente = await User.findOne({ email });

    if (usuarioExistente) {
      return res.status(409).json({ error: "El email ya está registrado" });
    }

    const user = await User.create({
      nombre: req.body.nombre,
      email,
      password: req.body.password,
    });

    res.status(201).json({
      token: createToken(user),
      user: publicUser(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: "El email ya está registrado" });
    }
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const email =
      typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    const user = await User.findOne({ email });

    if (!user || !(await user.comparePassword(req.body.password || ""))) {
      return res.status(401).json({ error: "Email o contraseña incorrectos" });
    }

    res.status(200).json({
      token: createToken(user),
      user: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
}

async function perfil(req, res, next) {
  try {
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    res.status(200).json(user);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  registro,
  login,
  perfil,
};
