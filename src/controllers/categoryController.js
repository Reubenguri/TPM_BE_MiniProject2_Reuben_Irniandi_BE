// src/controllers/categoryController.js — Logika CRUD Category via Prisma (error diteruskan ke errorHandler)

import prisma from "../utils/prismaClient.js";
import { kirimSukses, kirimTanpaIsi, buatErrorHttp } from "../utils/response.js";

// GET /api/categories → semua kategori + jumlah workout (_count)
export const getAllCategories = async (req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { workouts: true } } }, // "workouts" = nama relasi di schema.prisma
    });
    return kirimSukses(res, 200, "Berhasil mengambil data kategori", categories);
  } catch (error) {
    next(error);
  }
};

// GET /api/categories/:id → satu kategori + daftar workout-nya (terbaru dulu)
export const getCategoryById = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const category = await prisma.category.findUnique({
      where: { id },
      include: { workouts: { orderBy: { date: "desc" } } },
    });
    if (!category) throw buatErrorHttp(404, "Kategori tidak ditemukan");

    return kirimSukses(res, 200, "Berhasil mengambil data kategori", category);
  } catch (error) {
    next(error);
  }
};

// POST /api/categories → buat kategori baru (nama kembar → P2002 → 400 di errorHandler)
export const createCategory = async (req, res, next) => {
  try {
    const { name, label, description } = req.body;
    const category = await prisma.category.create({
      data: { name, label, description },
    });
    return kirimSukses(res, 201, "Kategori berhasil dibuat", category);
  } catch (error) {
    next(error);
  }
};

// PUT/PATCH /api/categories/:id → ubah hanya field yang dikirim
export const updateCategory = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) throw buatErrorHttp(404, "Kategori tidak ditemukan");

    const { name, label, description } = req.body;
    const category = await prisma.category.update({
      where: { id },
      data: { name, label, description }, // field bernilai undefined otomatis diabaikan Prisma
    });
    return kirimSukses(res, 200, "Kategori berhasil diperbarui", category);
  } catch (error) {
    next(error);
  }
};

// DELETE /api/categories/:id → tolak jika masih dipakai workout (sesuai onDelete: Restrict)
export const deleteCategory = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) throw buatErrorHttp(404, "Kategori tidak ditemukan");

    const jumlahWorkout = await prisma.workout.count({ where: { categoryId: id } });
    if (jumlahWorkout > 0) {
      throw buatErrorHttp(400, `Kategori masih dipakai oleh ${jumlahWorkout} workout`);
    }

    await prisma.category.delete({ where: { id } });
    return kirimTanpaIsi(res);
  } catch (error) {
    next(error);
  }
};
