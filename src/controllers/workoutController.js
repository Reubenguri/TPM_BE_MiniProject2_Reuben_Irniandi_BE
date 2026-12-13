// src/controllers/workoutController.js — Logika CRUD Workout via Prisma, selalu menyertakan data kategori induk

import prisma from "../utils/prismaClient.js";
import { kirimSukses, kirimTanpaIsi, buatErrorHttp } from "../utils/response.js";
import { estimateCalories } from "../../public/src/utils/helpers.js"; // rumus kalori SAMA dengan frontend & seed.js

const includeCategory = { category: { select: { id: true, name: true, label: true } } };

// Pastikan kategori ada, kembalikan datanya (dipakai create & update)
const cariKategoriAtau404 = async (categoryId) => {
  const category = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!category) throw buatErrorHttp(404, "Kategori tidak ditemukan");
  return category;
};

// GET /api/workouts?categoryId= → semua workout (opsional difilter), terbaru dulu
export const getAllWorkouts = async (req, res, next) => {
  try {
    const where = {};
    if (req.query.categoryId !== undefined && req.query.categoryId !== "") {
      const categoryId = Number(req.query.categoryId);
      if (!Number.isInteger(categoryId) || categoryId <= 0) {
        throw buatErrorHttp(400, "categoryId tidak valid");
      }
      where.categoryId = categoryId;
    }

    const workouts = await prisma.workout.findMany({
      where,
      orderBy: { date: "desc" },
      include: includeCategory,
    });
    return kirimSukses(res, 200, "Berhasil mengambil data workout", workouts);
  } catch (error) {
    next(error);
  }
};

// GET /api/workouts/:id → satu workout + kategorinya
export const getWorkoutById = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const workout = await prisma.workout.findUnique({
      where: { id },
      include: includeCategory,
    });
    if (!workout) throw buatErrorHttp(404, "Workout tidak ditemukan");

    return kirimSukses(res, 200, "Berhasil mengambil data workout", workout);
  } catch (error) {
    next(error);
  }
};

// POST /api/workouts → buat workout; kalori dihitung otomatis jika tidak dikirim
export const createWorkout = async (req, res, next) => {
  try {
    const { name, intensity, unit, date, calories, categoryId } = req.body;
    const category = await cariKategoriAtau404(categoryId);

    const workout = await prisma.workout.create({
      data: {
        name,
        intensity,
        unit,
        date: new Date(date), // teks "YYYY-MM-DD" → objek Date untuk kolom @db.Date
        calories: calories ?? estimateCalories({ category: category.name, intensity, unit }),
        categoryId,
      },
      include: includeCategory,
    });
    return kirimSukses(res, 201, "Workout berhasil dibuat", workout);
  } catch (error) {
    next(error);
  }
};

// PUT/PATCH /api/workouts/:id → ubah field yang dikirim; kalori dihitung ulang jika intensity/unit/kategori berubah
export const updateWorkout = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.workout.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!existing) throw buatErrorHttp(404, "Workout tidak ditemukan");

    const { name, intensity, unit, date, calories, categoryId } = req.body;
    const category =
      categoryId !== undefined ? await cariKategoriAtau404(categoryId) : existing.category;

    let kaloriBaru = calories;
    const perluHitungUlang =
      intensity !== undefined || unit !== undefined || categoryId !== undefined;
    if (kaloriBaru === undefined && perluHitungUlang) {
      kaloriBaru = estimateCalories({
        category: category.name,
        intensity: intensity ?? existing.intensity,
        unit: unit ?? existing.unit,
      });
    }

    const workout = await prisma.workout.update({
      where: { id },
      data: {
        name,
        intensity,
        unit,
        date: date !== undefined ? new Date(date) : undefined,
        calories: kaloriBaru,
        categoryId,
      },
      include: includeCategory,
    });
    return kirimSukses(res, 200, "Workout berhasil diperbarui", workout);
  } catch (error) {
    next(error);
  }
};

// DELETE /api/workouts/:id → hapus workout, balas 204 tanpa body
export const deleteWorkout = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.workout.findUnique({ where: { id } });
    if (!existing) throw buatErrorHttp(404, "Workout tidak ditemukan");

    await prisma.workout.delete({ where: { id } });
    return kirimTanpaIsi(res);
  } catch (error) {
    next(error);
  }
};
