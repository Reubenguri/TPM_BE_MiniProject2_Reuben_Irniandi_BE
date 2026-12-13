/**
 * asyncSim.js — Simulasi proses asynchronous (seolah-olah memanggil server).
 *
 * ✅ Diimplementasikan oleh: Reuben Irniandi.
 * Konsep: Promise, setTimeout, async/await, dan try...catch.
 *
 * Alur:
 *   app.js  --(await)-->  simulateCalorieCalcAndSave(formData)
 *                           ├─ tunggu 1.5 detik (delay)
 *                           ├─ kadang GAGAL acak (FAILURE_RATE) → lempar Error
 *                           └─ sukses → kembalikan { ...formData, calories }
 */

import { estimateCalories } from './helpers.js';

/** Lama simulasi "request ke server" (ms). */
export const SIMULATED_DELAY_MS = 1500;

/**
 * Peluang simulasi gagal (0.1 = 10%). Berguna untuk menguji blok catch.
 * Ubah ke 0 jika ingin selalu sukses, atau 1 untuk selalu gagal saat testing.
 */
export const FAILURE_RATE = 0.1;

/**
 * Menunda eksekusi selama `ms` milidetik.
 * @param {number} ms
 * @returns {Promise<void>} Promise yang resolve setelah `ms` milidetik.
 *
 * @example
 *   await delay(1500); // berhenti 1.5 detik, lalu lanjut
 */
export const delay = (ms) => {
  return new Promise((resolve) => {
    // `resolve` dikirim sebagai callback (tanpa tanda kurung),
    // sehingga baru dipanggil oleh setTimeout setelah `ms` milidetik.
    setTimeout(resolve, ms);
  });
};

/**
 * Simulasi: "Mengalkulasi Estimasi Kalori Terbakar & Menyimpan ke Server..."
 *
 * @param {{ name: string, category: string, intensity: number, unit: string, date: string }} workoutData
 *        Data form yang SUDAH divalidasi.
 * @returns {Promise<{ name: string, category: string, intensity: number, unit: string, date: string, calories: number }>}
 *        Data latihan + field `calories`.
 * @throws {Error} Jika simulasi server gagal (dilempar ulang supaya app.js bisa menampilkan pesan error).
 */
export const simulateCalorieCalcAndSave = async (workoutData) => {
  try {
    // Tunggu 1.5 detik seolah-olah sedang menghubungi server.
    await delay(SIMULATED_DELAY_MS);

    // Simulasi server gagal secara acak; `throw` langsung melompat ke blok catch.
    if (Math.random() < FAILURE_RATE) {
      throw new Error('Server sedang sibuk, coba lagi.');
    }

    // Hitung kalori, lalu kembalikan objek baru: data form + calories.
    const calories = estimateCalories(workoutData);
    return { ...workoutData, calories };
  } catch (error) {
    // Catat untuk debugging, lalu lempar ulang agar app.js tahu proses gagal.
    // Tanpa `throw`, fungsi dianggap sukses dan mengembalikan undefined.
    console.error('Error:', error);
    throw error;
  }
};
