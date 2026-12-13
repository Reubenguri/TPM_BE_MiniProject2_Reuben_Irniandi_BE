// src/config/app.config.js — Satu tempat untuk semua konfigurasi aplikasi (port, env, prefix API, CORS, folder public)

import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url)); // ES Module tidak punya __dirname bawaan

const port = Number(process.env.PORT) || 3000; // default 3000, diubah ke tipe angka
const env = process.env.NODE_ENV || "development"; // default "development"
const apiPrefix = "/api"; // prefix untuk semua route API

const cors = {
  // development: izinkan semua origin; production: hanya alamat frontend tertentu
  origin:
    env === "development"
      ? "*"
      : ["http://localhost:3000", "http://localhost:5500", "http://127.0.0.1:5500"],
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
};

const publicDir = path.join(__dirname, "..", "..", "public"); // src/config → naik 2 level ke root proyek

const config = { port, env, apiPrefix, cors, publicDir };

export default config;
