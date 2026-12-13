// app.js — Merakit aplikasi Express (middleware + router + error handler) TANPA menyalakan server

import express from "express";
import cors from "cors";
import config from "./src/config/app.config.js";
import router from "./src/routes/index.js";
import { notFound, errorHandler } from "./src/middlewares/errorHandler.js";

const app = express();

// URUTAN PEMASANGAN PENTING: cors → body parser → static → router → notFound → errorHandler
app.use(cors(config.cors)); // izinkan frontend dari origin lain (cth. Live Server)
app.use(express.json()); // baca body JSON
app.use(express.urlencoded({ extended: true })); // baca body form URL-encoded
app.use(express.static(config.publicDir)); // frontend Week 1 di http://localhost:PORT/
app.use(config.apiPrefix, router); // semua rute API di bawah /api
app.use(notFound); // URL tidak dikenal → 404
app.use(errorHandler); // PALING TERAKHIR: tangkap semua error

export default app;
