// src/routes/index.js — Router utama: cek kesehatan GET /api + gabungkan sub-router categories & workouts

import express from "express";
import categoryRoutes from "./categoryRoutes.js";
import workoutRoutes from "./workoutRoutes.js";
import { kirimSukses } from "../utils/response.js";

const router = express.Router();

router.get("/", (req, res) => {
  kirimSukses(res, 200, "Hussfit API berjalan", {
    resources: ["/api/categories", "/api/workouts"],
  });
});

router.use("/categories", categoryRoutes);
router.use("/workouts", workoutRoutes);

export default router;
