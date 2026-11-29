const { describe, it, before, after, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

const app = require("../app");
const User = require("../models/User");
const Product = require("../models/Product");
const authMiddleware = require("../middleware/authMiddleware");
const { requireAdmin } = require("../middleware/authMiddleware");
const errorHandler = require("../middleware/errorHandler");

const TEST_SECRET = "test-jwt-secret-key-for-auth-tests";

function makeRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe("Auth, RBAC & Error Handling", () => {
  let server;
  let baseUrl;
  let originalEnvSecret;

  const originalUserFindOne = User.findOne;
  const originalUserCreate = User.create;
  const originalUserFindById = User.findById;
  const originalProductFind = Product.find;
  const originalProductFindById = Product.findById;
  const originalProductCreate = Product.create;
  const originalProductFindByIdAndUpdate = Product.findByIdAndUpdate;
  const originalProductFindByIdAndDelete = Product.findByIdAndDelete;

  before(async () => {
    originalEnvSecret = process.env.JWT_SECRET;
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (originalEnvSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalEnvSecret;
    }
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => {
    process.env.JWT_SECRET = TEST_SECRET;
  });

  afterEach(() => {
    User.findOne = originalUserFindOne;
    User.create = originalUserCreate;
    User.findById = originalUserFindById;
    Product.find = originalProductFind;
    Product.findById = originalProductFindById;
    Product.create = originalProductCreate;
    Product.findByIdAndUpdate = originalProductFindByIdAndUpdate;
    Product.findByIdAndDelete = originalProductFindByIdAndDelete;
  });

  describe("POST /api/auth/registro", () => {
    it("returns 400 when req.body is missing", async () => {
      const res = await fetch(`${baseUrl}/api/auth/registro`, {
        method: "POST",
      });
      const data = await res.json();

      assert.equal(res.status, 400);
      assert.ok(data.error);
    });

    it("returns 400 when password is shorter than 6 characters", async () => {
      const res = await fetch(`${baseUrl}/api/auth/registro`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: "Ana",
          email: "ana@example.com",
          password: "123",
        }),
      });
      const data = await res.json();

      assert.equal(res.status, 400);
      assert.match(data.error, /6 caracteres/);
    });

    it("forces rol to cliente even when client sends rol: admin", async () => {
      let createdPayload = null;
      User.findOne = async () => null;
      User.create = async (payload) => {
        createdPayload = payload;
        return {
          _id: "507f1f77bcf86cd799439011",
          nombre: payload.nombre,
          email: payload.email,
          rol: payload.rol,
        };
      };

      const res = await fetch(`${baseUrl}/api/auth/registro`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: "  Ana Lopez ",
          email: "ANA@Example.com",
          password: "password123",
          rol: "admin",
        }),
      });
      const data = await res.json();

      assert.equal(res.status, 201);
      assert.equal(createdPayload.rol, "cliente");
      assert.equal(data.user.rol, "cliente");
      assert.equal(data.user.email, "ana@example.com");
      assert.equal(data.user.nombre, "Ana Lopez");
      assert.ok(data.token);
    });

    it("returns 409 on duplicate email", async () => {
      User.findOne = async () => ({ _id: "507f1f77bcf86cd799439011" });

      const res = await fetch(`${baseUrl}/api/auth/registro`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: "Ana",
          email: "ana@example.com",
          password: "password123",
        }),
      });
      const data = await res.json();

      assert.equal(res.status, 409);
      assert.equal(data.error, "El email ya está registrado");
    });
  });

  describe("POST /api/auth/login", () => {
    it("returns 400 when req.body is missing", async () => {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
      });
      const data = await res.json();

      assert.equal(res.status, 400);
      assert.ok(data.error);
    });

    it("returns 200 with token and publicUser on valid credentials", async () => {
      User.findOne = () => ({
        select: async () => ({
          _id: "507f1f77bcf86cd799439011",
          nombre: "Ana",
          email: "ana@example.com",
          rol: "cliente",
          comparePassword: async (pw) => pw === "password123",
        }),
      });

      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "  ANA@example.com ",
          password: "password123",
        }),
      });
      const data = await res.json();

      assert.equal(res.status, 200);
      assert.ok(data.token);
      assert.deepEqual(data.user, {
        id: "507f1f77bcf86cd799439011",
        nombre: "Ana",
        email: "ana@example.com",
        rol: "cliente",
      });
    });

    it("returns 401 on invalid password", async () => {
      User.findOne = () => ({
        select: async () => ({
          _id: "507f1f77bcf86cd799439011",
          nombre: "Ana",
          email: "ana@example.com",
          rol: "cliente",
          comparePassword: async () => false,
        }),
      });

      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "ana@example.com",
          password: "wrong-password",
        }),
      });
      const data = await res.json();

      assert.equal(res.status, 401);
      assert.equal(data.error, "Email o contraseña incorrectos");
    });

    it("returns 401 on non-string password without querying or crashing", async () => {
      let findOneCalled = false;
      User.findOne = () => {
        findOneCalled = true;
        return { select: async () => null };
      };

      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "ana@example.com",
          password: { $ne: "" },
        }),
      });
      const data = await res.json();

      assert.equal(res.status, 401);
      assert.equal(findOneCalled, false);
      assert.equal(data.error, "Email o contraseña incorrectos");
    });
  });

  describe("GET /api/auth/perfil", () => {
    it("returns publicUser shape consistent with login/registro", async () => {
      User.findById = async () => ({
        _id: "507f1f77bcf86cd799439011",
        nombre: "Ana",
        email: "ana@example.com",
        rol: "cliente",
        password: "hashed-should-not-leak",
        __v: 0,
      });

      const token = jwt.sign(
        { id: "507f1f77bcf86cd799439011", rol: "cliente" },
        TEST_SECRET
      );

      const res = await fetch(`${baseUrl}/api/auth/perfil`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();

      assert.equal(res.status, 200);
      assert.deepEqual(data, {
        id: "507f1f77bcf86cd799439011",
        nombre: "Ana",
        email: "ana@example.com",
        rol: "cliente",
      });
    });

    it("returns 404 when user does not exist", async () => {
      User.findById = async () => null;
      const token = jwt.sign(
        { id: "507f1f77bcf86cd799439011", rol: "cliente" },
        TEST_SECRET
      );

      const res = await fetch(`${baseUrl}/api/auth/perfil`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      assert.equal(res.status, 404);
    });
  });

  describe("authMiddleware & requireAdmin", () => {
    it("accepts extra whitespace between Bearer and token", async () => {
      User.findById = async () => ({
        _id: "507f1f77bcf86cd799439011",
        nombre: "Ana",
        email: "ana@example.com",
        rol: "cliente",
      });
      const token = jwt.sign(
        { id: "507f1f77bcf86cd799439011", rol: "cliente" },
        TEST_SECRET
      );

      const res = await fetch(`${baseUrl}/api/auth/perfil`, {
        headers: { Authorization: `Bearer   ${token}` },
      });

      assert.equal(res.status, 200);
    });

    it("returns 401 on whitespace-only token or invalid header", async () => {
      const res = await fetch(`${baseUrl}/api/auth/perfil`, {
        headers: { Authorization: "Bearer    " },
      });

      assert.equal(res.status, 401);
    });

    it("returns 500 when JWT_SECRET is missing", async () => {
      const token = jwt.sign(
        { id: "507f1f77bcf86cd799439011", rol: "cliente" },
        TEST_SECRET
      );
      delete process.env.JWT_SECRET;

      const res = await fetch(`${baseUrl}/api/auth/perfil`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();

      assert.equal(res.status, 500);
      assert.equal(data.error, "Error interno del servidor");
    });

    it("requireAdmin returns 403 for non-admin and calls next for admin", () => {
      const clientRes = makeRes();
      let called = false;
      requireAdmin({ user: { id: "1", rol: "cliente" } }, clientRes, () => {
        called = true;
      });
      assert.equal(called, false);
      assert.equal(clientRes.statusCode, 403);
      assert.equal(
        clientRes.body.error,
        "Acceso denegado: se requiere rol de administrador"
      );

      const adminRes = makeRes();
      let adminNextCalled = false;
      requireAdmin({ user: { id: "1", rol: "admin" } }, adminRes, () => {
        adminNextCalled = true;
      });
      assert.equal(adminNextCalled, true);
    });

    it("authMiddleware sets req.user = { id, rol } and omits extra claims", () => {
      const token = jwt.sign({ id: "u1", rol: "admin", extra: "x" }, TEST_SECRET);
      const req = {
        get: (header) => (header === "Authorization" ? `Bearer ${token}` : null),
      };
      const res = makeRes();
      let nextErr = null;
      authMiddleware(req, res, (err) => {
        nextErr = err || null;
      });

      assert.equal(nextErr, null);
      assert.deepEqual(req.user, { id: "u1", rol: "admin" });
    });
  });

  describe("errorHandler", () => {
    it("handles duplicate key code 11000 with 409", () => {
      const res = makeRes();
      errorHandler({ code: 11000, message: "dup" }, {}, res, () => {});
      assert.equal(res.statusCode, 409);
    });

    it("handles JsonWebTokenError and TokenExpiredError with 401", () => {
      const res1 = makeRes();
      errorHandler({ name: "JsonWebTokenError", message: "bad" }, {}, res1, () => {});
      assert.equal(res1.statusCode, 401);

      const res2 = makeRes();
      errorHandler({ name: "TokenExpiredError", message: "exp" }, {}, res2, () => {});
      assert.equal(res2.statusCode, 401);
    });

    it("handles body parser SyntaxError with 400 and internal SyntaxError with 500", () => {
      const parseErr = new SyntaxError("Unexpected token");
      parseErr.type = "entity.parse.failed";
      parseErr.status = 400;
      const resParse = makeRes();
      errorHandler(parseErr, {}, resParse, () => {});
      assert.equal(resParse.statusCode, 400);
      assert.equal(resParse.body.error, "JSON inválido");

      const internalSyntaxErr = new SyntaxError("Internal JS syntax error");
      const resInternal = makeRes();
      errorHandler(internalSyntaxErr, {}, resInternal, () => {});
      assert.equal(resInternal.statusCode, 500);
      assert.equal(resInternal.body.error, "Error interno del servidor");
    });
  });

  describe("Products RBAC", () => {
    it("allows public GET /api/productos and GET /api/productos/:id", async () => {
      Product.find = () => ({
        sort: async () => [{ _id: "p1", nombre: "Silla", precio: 100 }],
      });
      Product.findById = async () => ({ _id: "p1", nombre: "Silla", precio: 100 });

      const listRes = await fetch(`${baseUrl}/api/productos`);
      assert.equal(listRes.status, 200);

      const itemRes = await fetch(`${baseUrl}/api/productos/p1`);
      assert.equal(itemRes.status, 200);
    });

    it("returns 401 without token on POST/PUT/DELETE /api/productos", async () => {
      const postRes = await fetch(`${baseUrl}/api/productos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre: "Mesa", precio: 200 }),
      });
      assert.equal(postRes.status, 401);

      const putRes = await fetch(`${baseUrl}/api/productos/p1`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre: "Mesa" }),
      });
      assert.equal(putRes.status, 401);

      const delRes = await fetch(`${baseUrl}/api/productos/p1`, {
        method: "DELETE",
      });
      assert.equal(delRes.status, 401);
    });

    it("returns 403 for cliente role on POST/PUT/DELETE /api/productos", async () => {
      const clienteToken = jwt.sign(
        { id: "507f1f77bcf86cd799439011", rol: "cliente" },
        TEST_SECRET
      );

      const postRes = await fetch(`${baseUrl}/api/productos`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${clienteToken}`,
        },
        body: JSON.stringify({ nombre: "Mesa", precio: 200 }),
      });
      assert.equal(postRes.status, 403);

      const putRes = await fetch(`${baseUrl}/api/productos/p1`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${clienteToken}`,
        },
        body: JSON.stringify({ nombre: "Mesa" }),
      });
      assert.equal(putRes.status, 403);

      const delRes = await fetch(`${baseUrl}/api/productos/p1`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${clienteToken}` },
      });
      assert.equal(delRes.status, 403);
    });

    it("allows admin on POST/PUT/DELETE /api/productos and filters non-allowlisted fields", async () => {
      const adminToken = jwt.sign(
        { id: "507f1f77bcf86cd799439099", rol: "admin" },
        TEST_SECRET
      );

      let capturedCreate = null;
      let capturedUpdate = null;

      Product.create = async (payload) => {
        capturedCreate = payload;
        return { _id: "p1", ...payload };
      };
      Product.findByIdAndUpdate = async (_id, payload) => {
        capturedUpdate = payload;
        return { _id: "p1", ...payload };
      };
      Product.findByIdAndDelete = async () => ({ _id: "p1" });

      const postRes = await fetch(`${baseUrl}/api/productos`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          nombre: "Mesa",
          precio: 500,
          stock: 3,
          maliciousField: "drop-table",
        }),
      });
      assert.equal(postRes.status, 201);
      assert.equal(capturedCreate.maliciousField, undefined);
      assert.equal(capturedCreate.nombre, "Mesa");

      const putRes = await fetch(`${baseUrl}/api/productos/p1`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          precio: 550,
          _id: "override-attempt",
        }),
      });
      assert.equal(putRes.status, 200);
      assert.equal(capturedUpdate._id, undefined);
      assert.equal(capturedUpdate.precio, 550);

      const delRes = await fetch(`${baseUrl}/api/productos/p1`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(delRes.status, 200);
    });
  });
});
