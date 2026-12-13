// src/middlewares/validator.js — Validasi & rapikan input sebelum masuk controller (aturan sama dengan helpers.js frontend)

import { buatErrorHttp } from "../utils/response.js";

const UNIT_VALID = ["set", "repetisi", "menit"]; // harus sama dengan enum Unit di schema.prisma

// Bilangan bulat murni: "12abc" dan 12.7 DITOLAK (parseInt akan diam-diam menerimanya)
const keBilanganBulat = (nilai) => {
  if (nilai === "" || nilai === null || typeof nilai === "boolean") return NaN;
  const angka = Number(nilai);
  return Number.isInteger(angka) ? angka : NaN;
};

const bodyKosong = (body) => !body || Object.keys(body).length === 0;

// :id di URL harus bilangan bulat positif
export const validasiIdParam = (req, res, next) => {
  const id = keBilanganBulat(req.params.id);
  if (Number.isNaN(id) || id <= 0) {
    return next(buatErrorHttp(400, "ID tidak valid"));
  }
  req.params.id = id; // simpan versi angka untuk controller
  next();
};

// mode "create" → name & label wajib; mode "update" → hanya field yang dikirim yang dicek
export const validasiCategory = (mode = "create") => (req, res, next) => {
  if (mode === "update" && bodyKosong(req.body)) {
    return next(buatErrorHttp(400, "Tidak ada data untuk diperbarui"));
  }

  const body = req.body || {};
  const errors = {};

  if (mode === "create" || body.name !== undefined) {
    if (typeof body.name !== "string" || body.name.trim() === "") {
      errors.name = "Nama kategori wajib diisi";
    } else {
      const name = body.name.trim();
      if (/\s/.test(name) || name !== name.toLowerCase()) {
        errors.name = "Nama kategori harus huruf kecil tanpa spasi";
      } else if (name.length > 30) {
        errors.name = "Nama kategori maksimal 30 karakter"; // VarChar(30) di schema
      } else {
        body.name = name;
      }
    }
  }

  if (mode === "create" || body.label !== undefined) {
    if (typeof body.label !== "string" || body.label.trim() === "") {
      errors.label = "Label kategori wajib diisi";
    } else if (body.label.trim().length > 50) {
      errors.label = "Label kategori maksimal 50 karakter"; // VarChar(50) di schema
    } else {
      body.label = body.label.trim();
    }
  }

  if (body.description !== undefined && body.description !== null) {
    if (typeof body.description !== "string") {
      errors.description = "Deskripsi kategori harus berupa teks";
    } else {
      body.description = body.description.trim();
    }
  }

  if (Object.keys(errors).length > 0) {
    return next(buatErrorHttp(400, "Validasi gagal", errors));
  }
  next();
};

// mode "create" → semua field wajib kecuali calories; mode "update" → hanya field yang dikirim
export const validasiWorkout = (mode = "create") => (req, res, next) => {
  if (mode === "update" && bodyKosong(req.body)) {
    return next(buatErrorHttp(400, "Tidak ada data untuk diperbarui"));
  }

  const body = req.body || {};
  const errors = {};
  const dicek = (field) => mode === "create" || body[field] !== undefined;

  if (dicek("name")) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) {
      errors.name = "Nama latihan wajib diisi";
    } else if (name.length < 2 || name.length > 50) {
      errors.name = "Nama latihan harus 2 hingga 50 karakter";
    } else {
      body.name = name;
    }
  }

  if (dicek("intensity")) {
    const intensity = keBilanganBulat(body.intensity);
    if (Number.isNaN(intensity) || intensity < 1 || intensity > 1000) {
      errors.intensity = "Intensitas harus bilangan bulat 1 hingga 1000";
    } else {
      body.intensity = intensity;
    }
  }

  if (dicek("unit")) {
    if (!UNIT_VALID.includes(body.unit)) {
      errors.unit = `Unit harus salah satu dari: ${UNIT_VALID.join(", ")}`;
    }
  }

  if (dicek("date")) {
    const date = typeof body.date === "string" ? body.date.trim() : "";
    const parsed = new Date(date); // "YYYY-MM-DD" dibaca sebagai UTC, jadi toISOString() bisa dibandingkan langsung
    const valid =
      /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().startsWith(date); // menolak tanggal mustahil seperti 2026-02-31
    if (!valid) {
      errors.date = "Tanggal harus format YYYY-MM-DD yang valid";
    } else {
      body.date = date; // tetap teks; diubah ke Date di controller
    }
  }

  if (body.calories !== undefined && body.calories !== null && body.calories !== "") {
    const calories = Number(body.calories);
    if (!Number.isFinite(calories) || calories < 0) {
      errors.calories = "Kalori harus berupa angka ≥ 0";
    } else {
      body.calories = Math.round(calories); // kolom calories bertipe Int di schema
    }
  }

  if (dicek("categoryId")) {
    const categoryId = keBilanganBulat(body.categoryId);
    if (Number.isNaN(categoryId) || categoryId <= 0) {
      errors.categoryId = "categoryId harus bilangan bulat positif";
    } else {
      body.categoryId = categoryId;
    }
  }

  if (Object.keys(errors).length > 0) {
    return next(buatErrorHttp(400, "Validasi gagal", errors));
  }
  next();
};
