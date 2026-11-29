const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { getJwtSecret } = require("../middleware/authMiddleware");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function createHttpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function createToken(user) {
  return jwt.sign(
    { id: user._id.toString(), rol: user.rol },
    getJwtSecret(),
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

async function register(body) {
  if (!isPlainObject(body)) {
    throw createHttpError(400, "Datos de registro inválidos");
  }

  if (
    typeof body.nombre !== "string" ||
    typeof body.email !== "string" ||
    typeof body.password !== "string"
  ) {
    throw createHttpError(
      400,
      "Nombre, email y contraseña deben ser cadenas de texto"
    );
  }

  const nombre = body.nombre.trim();
  const email = body.email.trim().toLowerCase();
  const { password } = body;

  if (nombre.length < 2) {
    throw createHttpError(400, "El nombre debe tener al menos 2 caracteres");
  }

  if (!email || !EMAIL_REGEX.test(email)) {
    throw createHttpError(400, "El email es inválido");
  }

  if (password.length < 6) {
    throw createHttpError(400, "La contraseña debe tener al menos 6 caracteres");
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw createHttpError(409, "El email ya está registrado");
  }

  try {
    const user = await User.create({
      nombre,
      email,
      password,
      rol: "cliente",
    });

    return {
      token: createToken(user),
      user: publicUser(user),
    };
  } catch (error) {
    if (error.code === 11000) {
      throw createHttpError(409, "El email ya está registrado");
    }
    throw error;
  }
}

async function login(body) {
  if (!isPlainObject(body)) {
    throw createHttpError(400, "Datos de inicio de sesión inválidos");
  }

  if (typeof body.email !== "string" || typeof body.password !== "string") {
    throw createHttpError(401, "Email o contraseña incorrectos");
  }

  const email = body.email.trim().toLowerCase();
  if (!email || !body.password) {
    throw createHttpError(401, "Email o contraseña incorrectos");
  }

  const user = await User.findOne({ email }).select("+password");

  if (!user || !(await user.comparePassword(body.password))) {
    throw createHttpError(401, "Email o contraseña incorrectos");
  }

  return {
    token: createToken(user),
    user: publicUser(user),
  };
}

async function getProfile(userId) {
  const user = await User.findById(userId);

  if (!user) {
    throw createHttpError(404, "Usuario no encontrado");
  }

  return publicUser(user);
}

module.exports = {
  register,
  login,
  getProfile,
  publicUser,
};
