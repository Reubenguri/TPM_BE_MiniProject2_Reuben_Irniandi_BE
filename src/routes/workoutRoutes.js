// src/routes/workoutRoutes.js — Peta URL /api/workouts → validator → handler workoutController

import express from "express";
import {
  getAllWorkouts,
  getWorkoutById,
  createWorkout,
  updateWorkout,
  deleteWorkout,
} from "../controllers/workoutController.js";
import { validasiIdParam, validasiWorkout } from "../middlewares/validator.js";

const router = express.Router();

router.get("/", getAllWorkouts); // mendukung filter ?categoryId=
router.get("/:id", validasiIdParam, getWorkoutById);
router.post("/", validasiWorkout("create"), createWorkout);
router.put("/:id", validasiIdParam, validasiWorkout("update"), updateWorkout);
router.patch("/:id", validasiIdParam, validasiWorkout("update"), updateWorkout);
router.delete("/:id", validasiIdParam, deleteWorkout);

export default router;
