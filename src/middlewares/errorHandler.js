// src/middlewares/errorHandler.js — Penanganan error global: 404 rute tak dikenal + penerjemah error validasi/Prisma/JSON

import config from "../config/app.config.js";
import { kirimGagal, buatErrorHttp } from "../utils/response.js";

// Dipasang SETELAH semua rute → URL yang tidak cocok jadi error 404
export const notFound = (req, res, next) => {
  next(buatErrorHttp(404, `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`));
};

// Middleware error WAJIB punya 4 parameter (err, req, res, next) agar dikenali Express
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  const isDev = config.env === "development";

  if (isDev) {
    console.error("[ERROR DETAIL]", err); // detail lengkap hanya saat development
  } else {
    console.error("[ERROR]", err.message);
  }

  let statusCode = 500;
  let message = "Terjadi kesalahan pada server";
  let errors = null;

  if (err.type === "entity.parse.failed") {
    // Body JSON rusak (dicek PERTAMA karena error dari express.json() juga membawa statusCode 400)
    statusCode = 400;
    message = "Format JSON tidak valid";
  } else if (err.statusCode) {
    // Error buatan sendiri dari validator/controller (400 / 404)
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors || null;
  } else if (err.code === "P2025") {
    statusCode = 404;
    message = "Data tidak ditemukan";
  } else if (err.code === "P2000") {
    statusCode = 400;
    message = "Nilai terlalu panjang untuk kolom database";
  } else if (err.code === "P2002") {
    statusCode = 400;
    message = "Data dengan nilai tersebut sudah ada";
  } else if (err.code === "P2003") {
    statusCode = 400;
    message = "Relasi data tidak valid";
  } else if (err.name === "PrismaClientValidationError") {
    // Error validasi Prisma tidak punya err.code, dikenali lewat err.name
    statusCode = 400;
    message = "Format data tidak valid";
  }

  // Development: sertakan detail error untuk debugging; production: sembunyikan detail internal
  if (isDev && !err.statusCode) {
    errors = err.message;
  }

  return kirimGagal(res, statusCode, message, errors);
};
