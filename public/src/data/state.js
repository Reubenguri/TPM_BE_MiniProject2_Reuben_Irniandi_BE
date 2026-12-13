/**
 * state.js — Pengelola data IN-MEMORY (array of objects).
 *
 * ✅ Diimplementasikan oleh: Reuben Irniandi.
 *
 * Aturan:
 *  - File ini HANYA mengurus data. Tidak menyentuh DOM (document.*).
 *  - Data hilang saat halaman di-refresh (memang in-memory, tanpa localStorage).
 *  - Tidak mengembalikan referensi array/objek asli ke luar; selalu SALINAN
 *    (spread `[...arr]` / `{ ...obj }`) supaya data tidak diubah dari luar modul.
 */

import { generateId } from '../utils/helpers.js';

/**
 * Bentuk satu data latihan.
 * @typedef {Object} Workout
 * @property {string} id          ID unik (dari generateId()).
 * @property {string} name        Nama latihan, cth: "Bench Press".
 * @property {'dada'|'punggung'|'kaki'|'lengan'|'kardio'} category  Target otot / kategori.
 * @property {number} intensity   Jumlah set / repetisi / menit.
 * @property {'set'|'repetisi'|'menit'} unit  Satuan intensitas.
 * @property {string} date        Tanggal latihan "YYYY-MM-DD".
 * @property {number} calories    Estimasi kalori terbakar (kkal) dari asyncSim.
 * @property {number} createdAt   Timestamp dibuat (Date.now()).
 * @property {number} [updatedAt] Timestamp terakhir diedit (Date.now()).
 */

/**
 * Data masukan dari form + hasil kalkulasi kalori (belum punya id / timestamp).
 * @typedef {Omit<Workout, 'id' | 'createdAt' | 'updatedAt'>} WorkoutInput
 */

/**
 * Sumber data utama aplikasi. Dua data contoh di bawah boleh dihapus.
 * @type {Workout[]}
 */
let workouts = [
  {
    id: 'seed-1',
    name: 'Bench Press',
    category: 'dada',
    intensity: 4,
    unit: 'set',
    date: '2026-12-01',
    calories: 36,
    createdAt: 1764547200000,
  },
  {
    id: 'seed-2',
    name: 'Jogging Pagi',
    category: 'kardio',
    intensity: 30,
    unit: 'menit',
    date: '2026-12-08',
    calories: 300,
    createdAt: 1764547200001,
  },
];

/**
 * Mengambil semua latihan.
 * @returns {Workout[]} SALINAN array workouts.
 */
export const getAllWorkouts = () => {
  // Spread operator membuat array baru, sehingga array asli aman dari perubahan luar.
  return [...workouts];
};

/**
 * Mencari satu latihan berdasarkan id.
 * @param {string} id
 * @returns {Workout | undefined} Salinan objek latihan, atau undefined jika tidak ada.
 */
export const getWorkoutById = (id) => {
  // find() mengembalikan elemen PERTAMA yang cocok, atau undefined jika tidak ada.
  const found = workouts.find((workout) => workout.id === id);
  // Operator ternary: kembalikan salinan objek jika ketemu.
  return found ? { ...found } : undefined;
};

/**
 * CREATE — Menambah latihan baru.
 * @param {WorkoutInput} workoutData Data dari form (sudah divalidasi) + `calories`.
 * @returns {Workout} Latihan baru yang sudah tersimpan (lengkap dengan id & createdAt).
 */
export const addWorkout = (workoutData) => {
  // Objek baru: id unik + semua field dari form (spread) + waktu pembuatan.
  const newWorkout = {
    id: generateId(),
    ...workoutData,
    createdAt: Date.now(),
  };
  // push() menambahkan elemen ke akhir array.
  workouts.push(newWorkout);
  return { ...newWorkout };
};

/**
 * UPDATE — Mengubah latihan yang sudah ada.
 * @param {string} id
 * @param {Partial<WorkoutInput>} updates Field yang ingin diubah.
 * @returns {Workout | null} Latihan setelah diubah, atau null jika id tidak ditemukan.
 */
export const updateWorkout = (id, updates) => {
  // findIndex() mengembalikan posisi elemen, atau -1 jika tidak ditemukan.
  const index = workouts.findIndex((workout) => workout.id === id);
  if (index === -1) {
    return null;
  }
  // Urutan spread penting: key yang ditulis BELAKANGAN menimpa yang sebelumnya.
  // `id` dan `createdAt` ditulis setelah `...updates` agar tidak bisa tertimpa.
  const updatedWorkout = {
    ...workouts[index],
    ...updates,
    id: workouts[index].id,
    createdAt: workouts[index].createdAt,
    updatedAt: Date.now(),
  };
  workouts[index] = updatedWorkout;
  return { ...updatedWorkout };
  // Alternatif latihan: versi "immutable" dengan `workouts = workouts.map(...)`.
};

/**
 * DELETE — Menghapus latihan.
 * @param {string} id
 * @returns {boolean} true jika ada data yang terhapus, false jika id tidak ditemukan.
 */
export const deleteWorkout = (id) => {
  const previousLength = workouts.length;
  // filter() membuat array BARU berisi elemen yang lolos kondisi (id berbeda).
  workouts = workouts.filter((workout) => workout.id !== id);
  // Jika panjang berkurang, berarti ada data yang terhapus.
  return workouts.length < previousLength;
};
