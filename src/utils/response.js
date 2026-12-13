// src/utils/response.js — Helper format respons JSON yang seragam: { success, message, data | errors }

// Sukses → 200 (ambil/update data) atau 201 (data baru dibuat)
export const kirimSukses = (res, statusCode = 200, message = "Berhasil", data = null) => {
  return res.status(statusCode).json({ success: true, message, data });
};

// 204 No Content → dipakai setelah DELETE berhasil, tanpa body
export const kirimTanpaIsi = (res) => {
  return res.status(204).end();
};

// Gagal → 400 / 404 / 500 dengan bentuk yang konsisten
export const kirimGagal = (res, statusCode = 400, message = "Terjadi kesalahan", errors = null) => {
  return res.status(statusCode).json({ success: false, message, errors });
};

// Buat objek Error yang membawa statusCode → dilempar dari validator/controller, ditangkap errorHandler
export const buatErrorHttp = (statusCode, message, errors = null) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.errors = errors;
  return error;
};
