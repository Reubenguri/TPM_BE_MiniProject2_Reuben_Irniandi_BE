/**
 * api.js — Lapisan fetch() ke REST API backend (pengganti state.js yang berbasis array in-memory).
 *
 * Endpoint yang dipakai (lihat src/routes/):
 *   GET    /api/categories       → daftar kategori
 *   GET    /api/workouts         → daftar workout (+ objek category)
 *   GET    /api/workouts/:id     → satu workout
 *   POST   /api/workouts         → buat workout   (201)
 *   PUT    /api/workouts/:id     → ubah workout   (200)
 *   DELETE /api/workouts/:id     → hapus workout  (204, tanpa body)
 *
 * Semua respons backend berbentuk { success, message, data } atau { success: false, message, errors }.
 */

/** Alamat API backend (Express di server.js). */
export const BASE_URL = 'http://localhost:3000/api';

/** Batas waktu satu request (ms) agar UI tidak menunggu selamanya jika server macet. */
const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Nama field di backend → nama field di form Week 1 (agar error bisa tampil di bawah input yang benar).
 * Field lain (name, intensity, unit, date) namanya sudah sama.
 */
const SERVER_TO_FORM_FIELD = { categoryId: 'category' };

/* =========================================================
   FUNGSI BANTU
   ========================================================= */

/**
 * Mengirim request ke backend dan mengembalikan bagian `data` dari respons.
 * @param {string} path  contoh: '/workouts' atau '/workouts/3'
 * @param {{ method?: string, body?: object }} [options]
 * @returns {Promise<any>} isi `data` dari server, atau null untuk 204
 * @throws {Error} pesan dari server; `error.fieldErrors` berisi error per field (jika ada)
 */
const kirimRequest = async (path, { method = 'GET', body } = {}) => {
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    // fetch() hanya melempar error jika request tidak sampai ke server (server mati, jaringan putus, timeout)
    const pesan =
      error.name === 'TimeoutError'
        ? 'Server tidak merespons. Coba lagi beberapa saat lagi.'
        : 'Tidak dapat terhubung ke server. Pastikan backend sudah berjalan (npm run dev).';
    throw new Error(pesan, { cause: error });
  }

  // 204 No Content (DELETE berhasil) → tidak ada body untuk dibaca
  if (response.status === 204) return null;

  // Baca body sebagai JSON; jika bukan JSON (cth. halaman error HTML) anggap kosong
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(payload?.message ?? `Request gagal (HTTP ${response.status})`);
    error.status = response.status;
    error.fieldErrors = rapikanFieldErrors(payload?.errors);
    throw error;
  }

  return payload?.data ?? null;
};

/**
 * Mengubah errors per field dari server ke nama field form. Selain objek (cth. teks detail
 * error development) dikembalikan null karena tidak bisa dipetakan ke input mana pun.
 * @param {unknown} errors
 * @returns {Record<string, string> | null}
 */
const rapikanFieldErrors = (errors) => {
  if (!errors || typeof errors !== 'object') return null;
  return Object.fromEntries(
    Object.entries(errors).map(([field, pesan]) => [SERVER_TO_FORM_FIELD[field] ?? field, pesan]),
  );
};

/**
 * Server → bentuk Workout Week 1 yang dipakai render.js & helpers.js.
 * @param {object} workout  objek workout dari server (berisi objek `category`)
 * @returns {import('./state.js').Workout & { categoryId: number }}
 */
export const rapikanWorkout = (workout) => ({
  id: String(workout.id), // dataset di HTML selalu teks, jadi id dibandingkan sebagai teks
  name: workout.name,
  category: workout.category?.name ?? '', // "dada", "kaki", ... (kunci CATEGORIES di helpers.js)
  categoryId: workout.categoryId,
  intensity: workout.intensity,
  unit: workout.unit,
  date: String(workout.date).slice(0, 10), // "2026-12-14T00:00:00.000Z" → "2026-12-14"
  calories: workout.calories,
  createdAt: new Date(workout.createdAt).getTime(),
  updatedAt: new Date(workout.updatedAt).getTime(),
});

/**
 * Form Week 1 → body yang diminta backend (category teks → categoryId angka).
 * @param {{ name: string, category: string, intensity: number, unit: string, date: string, calories?: number }} formData
 * @param {Record<string, number>} categoryIdByName  peta "dada" → 1, hasil buatPetaKategori()
 * @returns {{ name: string, intensity: number, unit: string, date: string, calories?: number, categoryId: number }}
 */
export const siapkanBodyWorkout = ({ category, ...data }, categoryIdByName) => {
  const categoryId = categoryIdByName[category];
  if (!categoryId) {
    const error = new Error(`Kategori "${category}" tidak dikenal oleh server.`);
    error.fieldErrors = { category: 'Kategori tidak tersedia di server.' };
    throw error;
  }
  return { ...data, categoryId };
};

/**
 * Daftar kategori dari server → peta nama → id.
 * @param {{ id: number, name: string }[]} categories
 * @returns {Record<string, number>}
 */
export const buatPetaKategori = (categories) =>
  Object.fromEntries(categories.map(({ name, id }) => [name, id]));

/* =========================================================
   FUNGSI API
   ========================================================= */

/** GET /categories → daftar kategori dari server (apa adanya). */
export const fetchCategories = async () => {
  const categories = await kirimRequest('/categories');
  return Array.isArray(categories) ? categories : [];
};

/** GET /workouts → daftar workout yang sudah dirapikan. */
export const fetchWorkouts = async () => {
  const workouts = await kirimRequest('/workouts');
  return Array.isArray(workouts) ? workouts.map(rapikanWorkout) : [];
};

/** GET /workouts/:id → satu workout yang sudah dirapikan. */
export const fetchWorkoutById = async (id) => {
  const workout = await kirimRequest(`/workouts/${encodeURIComponent(id)}`);
  return rapikanWorkout(workout);
};

/** POST /workouts → workout baru (dirapikan). `body` hasil siapkanBodyWorkout(). */
export const createWorkout = async (body) => {
  const workout = await kirimRequest('/workouts', { method: 'POST', body });
  return rapikanWorkout(workout);
};

/** PUT /workouts/:id → workout setelah diubah (dirapikan). */
export const updateWorkout = async (id, body) => {
  const workout = await kirimRequest(`/workouts/${encodeURIComponent(id)}`, { method: 'PUT', body });
  return rapikanWorkout(workout);
};

/** DELETE /workouts/:id → tidak mengembalikan data (204). */
export const deleteWorkout = async (id) => {
  await kirimRequest(`/workouts/${encodeURIComponent(id)}`, { method: 'DELETE' });
};
