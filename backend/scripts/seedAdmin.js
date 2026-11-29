require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");

async function seedAdmin() {
  const nombre = (process.env.ADMIN_NOMBRE || "Administrador").trim();
  const email =
    typeof process.env.ADMIN_EMAIL === "string"
      ? process.env.ADMIN_EMAIL.trim().toLowerCase()
      : "";
  const password = process.env.ADMIN_PASSWORD;

  if (!email || typeof password !== "string" || !password) {
    console.error(
      "Faltan ADMIN_EMAIL o ADMIN_PASSWORD en las variables de entorno."
    );
    process.exit(1);
  }

  await connectDB();

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    existingUser.rol = "admin";
    await existingUser.save();
    console.log(`Usuario promovido a administrador: ${existingUser.email}`);
  } else {
    const admin = await User.create({
      nombre: nombre || "Administrador",
      email,
      password,
      rol: "admin",
    });
    console.log(`Usuario administrador creado: ${admin.email}`);
  }

  await mongoose.disconnect();
  process.exit(0);
}

seedAdmin().catch(async (error) => {
  console.error("Falló el seed de administrador:", error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
