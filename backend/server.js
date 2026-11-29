require("dotenv").config();

const connectDB = require("./config/db");
const app = require("./app");

const PORT = process.env.PORT || 3001;

async function start() {
  if (typeof process.env.JWT_SECRET !== "string" || !process.env.JWT_SECRET.trim()) {
    console.error("Falta la variable de entorno JWT_SECRET.");
    process.exit(1);
  }

  await connectDB();

  app.listen(PORT, () => {
    console.log(`Servidor backend escuchando en http://localhost:${PORT}`);
  });
}

start().catch((error) => {
  console.error("No se pudo iniciar el servidor:", error.message);
  process.exit(1);
});

