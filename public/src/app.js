/**
 * app.js — Entry point utama. Menghubungkan UI (render.js) dengan REST API backend (api.js).
 *
 * ✅ Diimplementasikan oleh: Reuben Irniandi.
 *
 * Pembagian peran:
 *   - api.js     → fetch() ke backend + merapikan data server ke bentuk Week 1 (tanpa DOM)
 *   - render.js  → semua urusan DOM & addEventListener
 *   - helpers.js → validasi form & estimasi kalori (rumus yang sama dipakai backend)
 *   - app.js     → "dirigen": memanggil fungsi-fungsi di atas sesuai urutan
 *
 * state.js & asyncSim.js (Week 1) tidak dipakai lagi: data kini tersimpan di MySQL lewat API.
 */

import {
  fetchCategories,
  fetchWorkouts,
  fetchWorkoutById,
  createWorkout,
  updateWorkout,
  deleteWorkout,
  siapkanBodyWorkout,
  buatPetaKategori,
} from './data/api.js';

import {
  bindFormSubmit,
  bindCancelEdit,
  bindListActions,
  renderWorkoutList,
  renderSummary,
  showFieldErrors,
  clearFieldErrors,
  setLoading,
  showStatus,
  setEditMode,
  resetForm,
  confirmDelete,
} from './ui/render.js';

import { validateWorkout, estimateCalories } from './utils/helpers.js';

const LOADING_MUAT = 'Memuat data latihan dari server...';
const LOADING_HAPUS = 'Menghapus latihan dari server...';

/**
 * ID latihan yang sedang diedit (teks). `null` berarti form dalam mode "Tambah".
 * @type {string | null}
 */
let editingId = null;

/** Salinan daftar workout terakhir dari server (dipakai untuk render ulang & mode edit). */
let workoutsCache = [];

/** Peta nama kategori → id kategori di database, cth. { dada: 1, kaki: 3 }. */
let categoryIdByName = {};

/** Menggambar ulang list + ringkasan dari cache (tanpa request ke server). */
const renderFromCache = () => {
  renderWorkoutList(workoutsCache, { editingId });
  renderSummary(workoutsCache);
};

/** Ambil kategori dari server dan simpan petanya. */
const loadCategories = async () => {
  categoryIdByName = buatPetaKategori(await fetchCategories());
};

/** Ambil daftar workout dari server, simpan ke cache, lalu render. Error dilempar ke pemanggil. */
const loadWorkouts = async () => {
  workoutsCache = await fetchWorkouts();
  renderFromCache();
};

/**
 * Muat ulang data dari server dengan indikator loading.
 * Jika gagal, data lama di layar tetap ditampilkan dan pesan error muncul.
 */
const refreshUI = async () => {
  setLoading(true, LOADING_MUAT);
  try {
    await loadWorkouts();
  } catch (error) {
    showStatus(`Gagal memuat data: ${error.message}`, 'error');
  } finally {
    setLoading(false);
  }
};

/**
 * Handler submit form (Tambah & Edit memakai handler yang sama).
 * @param {{ name: string, category: string, intensity: number | '', unit: string, date: string }} formData
 */
const handleSubmit = async (formData) => {
  // 1. Validasi di frontend dulu; jika ada error, tampilkan dan hentikan proses.
  const { isValid, errors } = validateWorkout(formData);
  if (!isValid) {
    showFieldErrors(errors);
    return;
  }

  clearFieldErrors();
  setLoading(true);

  // 2. Simpan ke server. Form TIDAK direset jika gagal, agar pengguna bisa langsung mencoba lagi.
  let saved;
  const sedangEdit = editingId !== null;
  try {
    // Jika kategori gagal dimuat saat awal (cth. server tadi mati), coba muat lagi sekarang.
    if (Object.keys(categoryIdByName).length === 0) await loadCategories();

    const calories = estimateCalories(formData);
    const body = siapkanBodyWorkout({ ...formData, calories }, categoryIdByName);

    saved = sedangEdit ? await updateWorkout(editingId, body) : await createWorkout(body);
  } catch (error) {
    if (error.fieldErrors) showFieldErrors(error.fieldErrors);
    showStatus(`Gagal menyimpan: ${error.message}`, 'error');
    setLoading(false);
    return;
  }

  // 3. Berhasil tersimpan → keluar dari mode edit, kosongkan form, dan ambil data terbaru.
  editingId = null;
  resetForm();
  try {
    await loadWorkouts();
    const aksi = sedangEdit ? 'diperbarui' : 'ditambahkan';
    showStatus(`Latihan ${aksi}. Kalori: ${saved.calories}`, 'success');
  } catch (error) {
    showStatus(`Latihan tersimpan, tetapi gagal memuat ulang daftar: ${error.message}`, 'error');
  } finally {
    setLoading(false);
  }
};

/**
 * Dipanggil saat tombol "Edit" pada sebuah kartu diklik.
 * @param {string} id
 */
const handleEdit = async (id) => {
  let workout = workoutsCache.find((item) => item.id === id);

  // Cadangan: jika tidak ada di cache, ambil langsung dari server.
  if (!workout) {
    setLoading(true, LOADING_MUAT);
    try {
      workout = await fetchWorkoutById(id);
    } catch (error) {
      showStatus(`Gagal membuka latihan: ${error.message}`, 'error');
      return;
    } finally {
      setLoading(false);
    }
  }

  editingId = id;
  setEditMode(workout);
  // Render ulang agar kartu yang sedang diedit ter-highlight.
  renderFromCache();
};

/**
 * Dipanggil saat tombol "Hapus" pada sebuah kartu diklik.
 * @param {string} id
 */
const handleDelete = async (id) => {
  const workout = workoutsCache.find((item) => item.id === id);
  if (!workout) return;
  if (!confirmDelete(workout.name)) return;

  setLoading(true, LOADING_HAPUS);
  try {
    await deleteWorkout(id);

    // Jika latihan yang dihapus sedang diedit, keluar dari mode edit.
    if (id === editingId) {
      editingId = null;
      resetForm();
    }

    await loadWorkouts();
    showStatus('Latihan sudah dihapus.', 'success');
  } catch (error) {
    showStatus(`Gagal menghapus: ${error.message}`, 'error');
  } finally {
    setLoading(false);
  }
};

/** Dipanggil saat tombol "Batal Edit" diklik. */
const handleCancelEdit = () => {
  editingId = null;
  resetForm();
  renderFromCache();
};

/** Inisialisasi aplikasi — dijalankan sekali saat halaman dimuat. */
const init = async () => {
  // Form kosong + tanggal hari ini.
  resetForm();

  // Pasang event listener. Handler dikirim TANPA "()" karena baru dijalankan saat event terjadi.
  bindFormSubmit(handleSubmit);
  bindCancelEdit(handleCancelEdit);
  bindListActions({ onEdit: handleEdit, onDelete: handleDelete });

  // Tampilkan daftar kosong dulu, lalu muat kategori + workout dari server.
  renderFromCache();
  setLoading(true, LOADING_MUAT);
  try {
    await loadCategories();
    await loadWorkouts();
  } catch (error) {
    showStatus(`Gagal memuat data dari server: ${error.message}`, 'error');
  } finally {
    setLoading(false);
  }
};

init();
