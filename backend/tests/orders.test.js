const { describe, it, before, after, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

const app = require("../app");
const Order = require("../models/Order");
const Product = require("../models/Product");

const TEST_SECRET = "test-jwt-secret-key-for-orders-tests";
const USER_ID = "507f1f77bcf86cd799439011";
const OTHER_USER_ID = "507f1f77bcf86cd799439022";
const PRODUCT_A_ID = "507f1f77bcf86cd799439101";
const PRODUCT_B_ID = "507f1f77bcf86cd799439102";

describe("Orders API", () => {
  let server;
  let baseUrl;
  let originalEnvSecret;
  let userToken;

  const originalProductFind = Product.find;
  const originalProductFindOneAndUpdate = Product.findOneAndUpdate;
  const originalProductUpdateOne = Product.updateOne;
  const originalOrderCreate = Order.create;
  const originalOrderFind = Order.find;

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
    userToken = jwt.sign({ id: USER_ID, rol: "cliente" }, TEST_SECRET);
  });

  afterEach(() => {
    Product.find = originalProductFind;
    Product.findOneAndUpdate = originalProductFindOneAndUpdate;
    Product.updateOne = originalProductUpdateOne;
    Order.create = originalOrderCreate;
    Order.find = originalOrderFind;
  });

  it("returns 400 when req.body is missing", async () => {
    const res = await fetch(`${baseUrl}/api/pedidos`, {
      method: "POST",
      headers: { Authorization: `Bearer ${userToken}` },
    });
    const data = await res.json();

    assert.equal(res.status, 400);
    assert.ok(data.error);
  });

  it("returns 400 when items is empty", async () => {
    const res = await fetch(`${baseUrl}/api/pedidos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({ items: [] }),
    });
    const data = await res.json();

    assert.equal(res.status, 400);
    assert.equal(data.error, "El pedido debe incluir items");
  });

  it("returns 404 when any product does not exist", async () => {
    Product.find = async () => [
      { _id: PRODUCT_A_ID, nombre: "Silla Roble", precio: 100, stock: 5 },
    ];

    const res = await fetch(`${baseUrl}/api/pedidos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        items: [
          { producto: PRODUCT_A_ID, cantidad: 1 },
          { productoId: PRODUCT_B_ID, cantidad: 1 },
        ],
      }),
    });
    const data = await res.json();

    assert.equal(res.status, 404);
    assert.equal(data.error, "Producto no encontrado");
  });

  it("returns 409 on stock exhaustion and rolls back previously decremented items", async () => {
    Product.find = async () => [
      { _id: PRODUCT_A_ID, nombre: "Silla Roble", precio: 100, stock: 5 },
      { _id: PRODUCT_B_ID, nombre: "Mesa Pino", precio: 500, stock: 1 },
    ];

    const decrements = [];
    const rollbacks = [];
    let orderCreateCalled = false;

    Product.findOneAndUpdate = async (filter, update) => {
      decrements.push({ filter, update });
      if (filter._id === PRODUCT_A_ID) {
        return { _id: PRODUCT_A_ID, nombre: "Silla Roble", precio: 100, stock: 3 };
      }
      return null;
    };

    Product.updateOne = async (filter, update) => {
      rollbacks.push({ filter, update });
      return { acknowledged: true };
    };

    Order.create = async () => {
      orderCreateCalled = true;
      return {};
    };

    const res = await fetch(`${baseUrl}/api/pedidos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        items: [
          { producto: PRODUCT_A_ID, cantidad: 2 },
          { producto: PRODUCT_B_ID, cantidad: 3 },
        ],
      }),
    });
    const data = await res.json();

    assert.equal(res.status, 409);
    assert.equal(data.error, "Stock insuficiente para Mesa Pino");
    assert.equal(orderCreateCalled, false);
    assert.equal(decrements.length, 2);
    assert.deepEqual(rollbacks, [
      {
        filter: { _id: PRODUCT_A_ID },
        update: { $inc: { stock: 2 } },
      },
    ]);
  });

  it("ignores client usuario/precio/total/estado, merges duplicate items, calculates total from DB, and decrements stock", async () => {
    Product.find = async () => [
      { _id: PRODUCT_A_ID, nombre: "Silla Roble", precio: 1500, stock: 10 },
      { _id: PRODUCT_B_ID, nombre: "Mesa Pino", precio: 4000, stock: 5 },
    ];

    const decremented = [];
    let createdOrderPayload = null;

    Product.findOneAndUpdate = async (filter, update) => {
      decremented.push({ filter, update });
      if (filter._id === PRODUCT_A_ID) {
        return { _id: PRODUCT_A_ID, nombre: "Silla Roble", precio: 1500, stock: 7 };
      }
      if (filter._id === PRODUCT_B_ID) {
        return { _id: PRODUCT_B_ID, nombre: "Mesa Pino", precio: 4000, stock: 4 };
      }
      return null;
    };

    Order.create = async (payload) => {
      createdOrderPayload = payload;
      return { _id: "507f1f77bcf86cd799439200", ...payload };
    };

    const res = await fetch(`${baseUrl}/api/pedidos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        usuario: OTHER_USER_ID,
        total: 1,
        estado: "entregado",
        items: [
          { producto: `  ${PRODUCT_A_ID.toUpperCase()} `, cantidad: 2, precio: 1 },
          { productoId: PRODUCT_A_ID, cantidad: 1, precio: 1 },
          { producto: PRODUCT_B_ID, cantidad: 1, precio: 1 },
        ],
      }),
    });
    const data = await res.json();

    assert.equal(res.status, 201);
    assert.equal(decremented.length, 2);
    assert.deepEqual(decremented[0], {
      filter: { _id: PRODUCT_A_ID, stock: { $gte: 3 } },
      update: { $inc: { stock: -3 } },
    });
    assert.deepEqual(decremented[1], {
      filter: { _id: PRODUCT_B_ID, stock: { $gte: 1 } },
      update: { $inc: { stock: -1 } },
    });

    assert.equal(createdOrderPayload.usuario, USER_ID);
    assert.equal(createdOrderPayload.estado, "pendiente");
    assert.equal(createdOrderPayload.total, 8500);
    assert.deepEqual(createdOrderPayload.items, [
      {
        producto: PRODUCT_A_ID,
        nombre: "Silla Roble",
        precio: 1500,
        cantidad: 3,
      },
      {
        producto: PRODUCT_B_ID,
        nombre: "Mesa Pino",
        precio: 4000,
        cantidad: 1,
      },
    ]);
    assert.equal(data.total, 8500);
    assert.equal(data.estado, "pendiente");
  });

  it("isolates GET /api/pedidos/mis-pedidos to the authenticated user", async () => {
    let queriedFilter = null;
    const userOrders = [
      { _id: "o1", usuario: USER_ID, total: 1500, estado: "pendiente", items: [] },
    ];

    Order.find = (filter) => {
      queriedFilter = filter;
      return {
        sort: async () => userOrders,
      };
    };

    const res = await fetch(`${baseUrl}/api/pedidos/mis-pedidos`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    const data = await res.json();

    assert.equal(res.status, 200);
    assert.deepEqual(queriedFilter, { usuario: USER_ID });
    assert.deepEqual(data, userOrders);
  });
});
