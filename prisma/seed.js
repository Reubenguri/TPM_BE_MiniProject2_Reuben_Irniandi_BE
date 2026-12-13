// prisma/seed.js — Isi database: 5 kategori + 20 workout (jalankan: npm run db:seed, cek: npm run prisma:studio)

import prisma from "../src/utils/prismaClient.js"; // "../" naik dari prisma/ ke root; akhiran .js wajib di ES Modules
import { estimateCalories } from "../public/src/utils/helpers.js"; // rumus kalori yang SAMA dengan frontend agar angka sinkron

// name = value <option> kategori di index.html, label = teks tampilan (sama dengan CATEGORIES di helpers.js)
const categories = [
  { name: "dada", label: "Dada", description: "Latihan untuk otot dada." },
  { name: "punggung", label: "Punggung", description: "Latihan untuk otot punggung." },
  { name: "kaki", label: "Kaki", description: "Latihan untuk otot kaki." },
  { name: "lengan", label: "Lengan", description: "Latihan untuk otot lengan." },
  { name: "kardio", label: "Kardio", description: "Latihan kardio untuk kebugaran." },
];

// unit harus persis "set" | "repetisi" | "menit" (enum Unit); tanggal lampau = "Selesai", tanggal mendatang = "Terjadwal" di UI
const workouts = [
  { name: "Bench Press", intensity: 4, unit: "set", date: "2026-11-28", categoryName: "dada" },
  { name: "Incline Dumbbell Press", intensity: 3, unit: "set", date: "2026-11-29", categoryName: "dada" },
  { name: "Push-ups", intensity: 20, unit: "repetisi", date: "2026-11-30", categoryName: "dada" },
  { name: "Pull-ups", intensity: 4, unit: "set", date: "2026-12-01", categoryName: "punggung" },
  { name: "Lat Pulldown", intensity: 3, unit: "set", date: "2026-12-02", categoryName: "punggung" },
  { name: "Barbell Row", intensity: 4, unit: "set", date: "2026-12-03", categoryName: "punggung" },
  { name: "Squats", intensity: 5, unit: "set", date: "2026-12-04", categoryName: "kaki" },
  { name: "Lunges", intensity: 4, unit: "set", date: "2026-12-05", categoryName: "kaki" },
  { name: "Leg Press", intensity: 3, unit: "set", date: "2026-12-06", categoryName: "kaki" },
  { name: "Bicep Curls", intensity: 4, unit: "set", date: "2026-12-07", categoryName: "lengan" },
  { name: "Tricep Dips", intensity: 3, unit: "set", date: "2026-12-08", categoryName: "lengan" },
  { name: "Hammer Curls", intensity: 12, unit: "repetisi", date: "2026-12-09", categoryName: "lengan" },
  { name: "Running", intensity: 30, unit: "menit", date: "2026-12-10", categoryName: "kardio" },
  { name: "Cycling", intensity: 45, unit: "menit", date: "2026-12-11", categoryName: "kardio" },
  { name: "Jump Rope", intensity: 10, unit: "menit", date: "2026-12-12", categoryName: "kardio" },
  { name: "Burpees", intensity: 15, unit: "repetisi", date: "2026-12-13", categoryName: "kardio" },
  { name: "Mountain Climbers", intensity: 20, unit: "repetisi", date: "2026-12-16", categoryName: "kardio" },
  { name: "Plank", intensity: 3, unit: "menit", date: "2026-12-17", categoryName: "kardio" },
  { name: "Deadlifts", intensity: 5, unit: "set", date: "2026-12-18", categoryName: "punggung" },
  { name: "Leg Curls", intensity: 4, unit: "set", date: "2026-12-20", categoryName: "kaki" },
];

async function main() {
  try {
    // Hapus anak (workout) dulu baru induk (category), karena onDelete: Restrict menolak urutan terbalik
    await prisma.workout.deleteMany();
    await prisma.category.deleteMany();

    // Simpan kategori satu per satu agar id-nya didapat (createMany di MySQL tidak mengembalikan id)
    const categoryIdByName = {};
    for (const category of categories) {
      const savedCategory = await prisma.category.create({ data: category });
      categoryIdByName[category.name] = savedCategory.id;
    }

    // Ganti categoryName (teks bantuan) dengan categoryId, ubah tanggal ke Date, dan hitung kalori
    const workoutRows = workouts.map(({ categoryName, ...workoutData }) => {
      const categoryId = categoryIdByName[categoryName];
      if (!categoryId) {
        throw new Error(`Kategori "${categoryName}" tidak ditemukan.`);
      }
      return {
        ...workoutData,
        date: new Date(workoutData.date),
        calories: estimateCalories({ category: categoryName, intensity: workoutData.intensity, unit: workoutData.unit }),
        categoryId,
      };
    });

    // Simpan semua workout sekaligus dalam satu query
    await prisma.workout.createMany({ data: workoutRows });

    const categoryCount = await prisma.category.count();
    const workoutCount = await prisma.workout.count();
    console.log(`Seeding selesai: ${categoryCount} kategori, ${workoutCount} workout.`);
  } catch (error) {
    console.error("Seeding gagal:", error);
    process.exitCode = 1; // tandai gagal tanpa process.exit() agar finally tetap jalan
  } finally {
    await prisma.$disconnect(); // tutup koneksi database
  }
}

main();
