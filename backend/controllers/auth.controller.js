const authService = require("../services/auth.service");

async function registro(req, res, next) {
  try {
    const result = await authService.register(req.body);
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const result = await authService.login(req.body);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

async function perfil(req, res, next) {
  try {
    const user = await authService.getProfile(req.user.id);
    return res.status(200).json(user);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  registro,
  login,
  perfil,
};
