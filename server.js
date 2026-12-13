// server.js — Entry point: muat .env, uji koneksi database, nyalakan server, dan tangani shutdown

import "dotenv/config"; // HARUS import pertama: import ES Module di-hoist, jadi .env dimuat sebelum config dibaca
import app from "./app.js";
import config from "./src/config/app.config.js";
import prisma from "./src/utils/prismaClient.js";

let server; // menyimpan instance server HTTP untuk ditutup saat shutdown

const startServer = async () => {
  try {
    await prisma.$connect(); // uji koneksi database
    console.log("Koneksi database berhasil");

    server = app.listen(config.port, () => {
      console.log(`Server berjalan di http://localhost:${config.port}`);
    });
  } catch (error) {
    console.error("Gagal menyalakan server / koneksi database gagal:", error.message);
    await prisma.$disconnect();
    process.exit(1);
  }
};

// Ctrl+C / proses dimatikan → putuskan Prisma → tutup server → keluar
const gracefulShutdown = async (signal) => {
  console.log(`Menerima sinyal ${signal}. Mematikan server...`);
  try {
    await prisma.$disconnect();
    console.log("Koneksi Prisma ditutup");

    if (server) {
      server.close(() => {
        console.log("Server HTTP ditutup");
        process.exit(0);
      });
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error("Terjadi kesalahan saat mematikan server:", err);
    process.exit(1);
  }
};

process.on("SIGINT", gracefulShutdown);
process.on("SIGTERM", gracefulShutdown);

startServer();
