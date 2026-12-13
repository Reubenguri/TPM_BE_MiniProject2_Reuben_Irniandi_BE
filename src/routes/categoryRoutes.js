// src/routes/categoryRoutes.js — Peta URL /api/categories → validator → handler categoryController

import express from "express";
import {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/categoryController.js";
import { validasiIdParam, validasiCategory } from "../middlewares/validator.js";

const router = express.Router();

router.get("/", getAllCategories);
router.get("/:id", validasiIdParam, getCategoryById);
router.post("/", validasiCategory("create"), createCategory);
router.put("/:id", validasiIdParam, validasiCategory("update"), updateCategory);
router.patch("/:id", validasiIdParam, validasiCategory("update"), updateCategory);
router.delete("/:id", validasiIdParam, deleteCategory);

export default router;
