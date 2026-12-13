# Hussfit — Personal Gym & Workout Tracker (Mini Project 2)

**Hussfit** adalah aplikasi pencatat latihan gym & jadwal workout. Proyek ini merupakan **lanjutan dari prototipe Week 1**: dulu seluruh data hanya disimpan di **array in-memory** (`state.js`) dan hilang setiap kali halaman di-refresh. Pada Mini Project 2, aplikasi di-upgrade menjadi arsitektur **Client-Server**:

- **Server (backend)** — REST API dengan **Express.js**, data tersimpan permanen di **MySQL** dan diakses melalui **Prisma ORM**.
- **Client (frontend)** — UI Week 1 (HTML, CSS, Vanilla JS) tetap utuh, tetapi kini mengambil & menyimpan data lewat `fetch()` + `async/await`, lengkap dengan indikator loading dan pesan error.

```
┌──────────────────────┐   HTTP + JSON (fetch)   ┌──────────────────────┐   Prisma Client   ┌─────────┐
│ Frontend (public/)   │ ──────────────────────▶ │ Express REST API     │ ────────────────▶ │  MySQL  │
│ index.html, app.js,  │ ◀────────────────────── │ routes → validator → │ ◀──────────────── │         │
│ api.js, render.js    │   { success, data }     │ controllers          │                   │         │
└──────────────────────┘                         └──────────────────────┘                   └─────────┘
```

- **Nama proyek:** TPM_BE_MiniProject2_Reuben_Irniandi_BE
- **Penulis:** Reuben Irniandi

---

## Daftar Isi

1. [Tech Stack](#1-tech-stack)
2. [Struktur Folder](#2-struktur-folder)
3. [Desain Database (Relasi 1-to-Many)](#3-desain-database-relasi-1-to-many)
4. [Instalasi & Menjalankan di Lokal](#4-instalasi--menjalankan-di-lokal)
5. [Dokumentasi API](#5-dokumentasi-api)
6. [Pengujian dengan Postman](#6-pengujian-dengan-postman)
7. [Menjalankan Frontend](#7-menjalankan-frontend)
8. [Troubleshooting](#8-troubleshooting)

---

## 1. Tech Stack

| Bagian             | Teknologi                                      | Versi    |
| ------------------ | ---------------------------------------------- | -------- |
| Runtime            | Node.js (**ES Modules**, `"type": "module"`)   | ≥ 18.18  |
| Web framework      | Express.js                                     | 4.22     |
| Database           | MySQL (lokal / MAMP)                           | 5.7 / 8  |
| ORM                | Prisma ORM + Prisma Client                     | 6.19     |
| Middleware         | `cors`, `express.json()`, `express.static()`   | cors 2.8 |
| Konfigurasi        | `dotenv` (file `.env`)                         | 16.6     |
| Dev tool           | `nodemon` (auto-restart saat file berubah)     | 3.1      |
| Frontend           | HTML, CSS, Vanilla JavaScript + `fetch()`      | —        |
| Pengujian API      | Postman (Collection v2.1)                      | —        |

---

## 2. Struktur Folder

```
TPM_BE_MiniProject2_Reuben_Irniandi_BE/
├── prisma/
│   ├── schema.prisma               # Model Category & Workout + enum Unit (relasi 1:N)
│   ├── migrations/
│   │   ├── 20261213122122_init/
│   │   │   └── migration.sql       # SQL hasil Prisma Migrate (CREATE TABLE + FOREIGN KEY)
│   │   └── migration_lock.toml
│   └── seed.js                     # Seeder: 5 kategori + 20 workout
├── src/
│   ├── config/
│   │   └── app.config.js           # Port, NODE_ENV, prefix /api, opsi CORS, lokasi folder public
│   ├── controllers/
│   │   ├── categoryController.js   # CRUD Category (findMany, findUnique, create, update, delete)
│   │   └── workoutController.js    # CRUD Workout (+ include category, hitung kalori otomatis)
│   ├── routes/
│   │   ├── index.js                # Router utama: GET /api + mount /categories & /workouts
│   │   ├── categoryRoutes.js       # express.Router() untuk /api/categories
│   │   └── workoutRoutes.js        # express.Router() untuk /api/workouts
│   ├── middlewares/
│   │   ├── errorHandler.js         # notFound (404) + global error handler (400/404/500)
│   │   └── validator.js            # Validasi :id, body Category, body Workout
│   └── utils/
│       ├── prismaClient.js         # Satu instance PrismaClient untuk seluruh backend
│       └── response.js             # Helper respons JSON seragam (kirimSukses, kirimGagal, ...)
├── public/                         # Frontend Week 1 (disajikan statis oleh Express)
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   └── src/
│       ├── app.js                  # Entry point UI: memanggil api.js + loading & error
│       ├── data/
│       │   ├── api.js              # Lapisan fetch() + async/await ke REST API
│       │   └── state.js            # (arsip Week 1) array in-memory, tidak dipakai lagi
│       ├── ui/
│       │   └── render.js           # Semua manipulasi DOM
│       └── utils/
│           ├── helpers.js          # Validasi form, format, estimasi kalori
│           └── asyncSim.js         # (arsip Week 1) simulasi async, tidak dipakai lagi
├── .env                            # Kredensial lokal (TIDAK di-push, ada di .gitignore)
├── .env.example                    # Contoh isi .env (wajib di-push)
├── .gitignore                      # Mengabaikan node_modules/ dan .env
├── app.js                          # Merakit aplikasi Express (middleware, router, error handler)
├── server.js                       # Entry point: load .env, cek koneksi DB, listen, graceful shutdown
├── package.json
├── package-lock.json
├── postman_collection.json         # Collection Postman v2.1 (42 request, positif & negatif)
└── README.md
```

---

## 3. Desain Database (Relasi 1-to-Many)

Satu **Category** (target otot) memiliki **banyak Workout**; setiap Workout hanya milik **satu** Category.

```
┌──────────────────────────┐            ┌──────────────────────────────┐
│ Category            (1)  │            │ Workout                 (N)  │
├──────────────────────────┤            ├──────────────────────────────┤
│ id          Int  PK      │◀───────────│ categoryId  Int  FK          │
│ name        VarChar(30)  │  1 ─── N   │ id          Int  PK          │
│             UNIQUE       │            │ name        VarChar(50)      │
│ label       VarChar(50)  │            │ intensity   Int              │
│ description String?      │            │ unit        Unit (enum)      │
│ createdAt   DateTime     │            │ date        Date             │
│ updatedAt   DateTime     │            │ calories    Int  default 0   │
│                          │            │ createdAt   DateTime         │
│ workouts    Workout[]  ← │ (virtual)  │ updatedAt   DateTime         │
└──────────────────────────┘            │ category    Category     ← (virtual)
                                        └──────────────────────────────┘
enum Unit { set, repetisi, menit }
```

Potongan `prisma/schema.prisma`:

```prisma
model Category {
  id          Int       @id @default(autoincrement())
  name        String    @unique @db.VarChar(30)
  label       String    @db.VarChar(50)
  description String?
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  workouts    Workout[]                       // sisi "Many" (tidak jadi kolom di MySQL)
}

model Workout {
  id         Int      @id @default(autoincrement())
  name       String   @db.VarChar(50)
  intensity  Int
  unit       Unit
  date       DateTime @db.Date
  calories   Int      @default(0)
  categoryId Int                              // kolom foreign key yang nyata
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt
  category   Category @relation(fields: [categoryId], references: [id], onDelete: Restrict)

  @@index([categoryId])
}
```

**Keputusan desain:**

| Aturan | Alasan |
| --- | --- |
| `Category.name` `@unique` | Nama kunci kategori (`dada`, `kaki`, …) tidak boleh kembar; pelanggaran → `400`. |
| `categoryId` + `@relation(...)` | Foreign key di tabel `Workout` → `Category.id` (`FOREIGN KEY ... REFERENCES Category(id)` di `migration.sql`). |
| `onDelete: Restrict` | Kategori yang masih punya workout **tidak bisa dihapus**; controller mengecek dulu dan membalas `400` dengan pesan jelas. |
| `@@index([categoryId])` | Mempercepat filter `GET /api/workouts?categoryId=`. |
| `enum Unit` | Database hanya menerima `set`, `repetisi`, atau `menit`. |
| `@db.Date` | Hanya menyimpan tanggal (tanpa jam). |

**Data seed** (`npm run db:seed`): 5 kategori — `dada`, `punggung`, `kaki`, `lengan`, `kardio` — dan **20 workout** yang tersebar ke kelima kategori tersebut. Kalori dihitung dengan rumus `estimateCalories()` yang sama dengan frontend.

---

## 4. Instalasi & Menjalankan di Lokal

### 4.1 Prasyarat
- **Node.js** ≥ 18.18 dan npm
- **MySQL** yang sedang berjalan — salah satu dari:
  - MySQL lokal (port default **3306**), atau
  - **MAMP** (macOS/Windows) — MySQL MAMP memakai port **8889**, user/password default `root` / `root`.

### 4.2 Clone & install dependency
```bash
git clone <url-repo-ini>
cd TPM_BE_MiniProject2_Reuben_Irniandi_BE
npm install
```

### 4.3 Setup file `.env`
Salin contoh lalu isi dengan kredensial MySQL milikmu sendiri:
```bash
cp .env.example .env
```

```env
DATABASE_URL="mysql://USER:PASSWORD@localhost:3306/nama_database"
PORT=3000
NODE_ENV=development
```

| Lingkungan        | Contoh `DATABASE_URL`                                          |
| ----------------- | -------------------------------------------------------------- |
| MySQL lokal       | `mysql://root:passwordmu@localhost:3306/workout_tracker`       |
| **MAMP**          | `mysql://root:root@localhost:8889/workout_tracker`             |

> ⚠️ **Perhatikan port-nya.** MySQL biasa memakai `3306`, sedangkan MAMP memakai `8889`. Salah port adalah penyebab paling umum error `P1001: Can't reach database server`. Cek port MAMP di **MAMP → Preferences/Settings → Ports**.
>
> Jangan pernah meng-commit file `.env` — file ini sudah diabaikan oleh `.gitignore`. Yang di-push hanya `.env.example`.

### 4.4 Migrasi database
```bash
npm run prisma:migrate
```
Perintah ini (`prisma migrate dev`) akan membuat database jika belum ada, menjalankan `prisma/migrations/` untuk membuat tabel `Category` & `Workout`, lalu men-generate Prisma Client.

### 4.5 Isi data dummy
```bash
npm run db:seed
```
Output yang diharapkan: `Seeding selesai: 5 kategori, 20 workout.`

> Seeder **menghapus seluruh data lama** (workout dulu, baru kategori) sebelum mengisi ulang.

### 4.6 Jalankan server
```bash
npm run dev     # development, auto-restart dengan nodemon
# atau
npm start       # node server.js biasa
```
Server siap jika terminal menampilkan:
```
Koneksi database berhasil
Server berjalan di http://localhost:3000
```
Cek cepat: buka `http://localhost:3000/api` → `{"success":true,"message":"Hussfit API berjalan", ...}`.

### 4.7 Menghentikan server dengan aman
Tekan **`Ctrl + C`** di terminal tempat server berjalan. Server menjalankan *graceful shutdown*:
```
Menerima sinyal SIGINT. Mematikan server...
Koneksi Prisma ditutup
Server HTTP ditutup
```
Hindari menutup paksa jendela terminal atau `kill -9`, karena koneksi Prisma ke MySQL tidak sempat ditutup. Saat nodemon berjalan, ketik `rs` + Enter untuk restart manual.

### 4.8 Daftar script npm

| Script                    | Fungsi                                           |
| ------------------------- | ------------------------------------------------ |
| `npm run dev`             | Jalankan server dengan nodemon                   |
| `npm start`               | Jalankan server dengan node                      |
| `npm run prisma:migrate`  | Buat/terapkan migrasi database                   |
| `npm run prisma:generate` | Generate ulang Prisma Client                     |
| `npm run prisma:studio`   | Buka Prisma Studio (GUI untuk melihat isi tabel) |
| `npm run db:seed`         | Jalankan `prisma/seed.js`                        |
| `npm run db:reset`        | Hapus database, migrasi ulang, lalu seed         |

---

## 5. Dokumentasi API

**Base URL:** `http://localhost:3000/api`
Semua request ber-body memakai header `Content-Type: application/json`.

### 5.1 Daftar endpoint

| Method   | Endpoint                         | Deskripsi                                                   | Sukses |
| -------- | -------------------------------- | ----------------------------------------------------------- | ------ |
| `GET`    | `/api`                           | Cek kesehatan API & daftar resource                         | `200`  |
| **Category (parent)** | | | |
| `GET`    | `/api/categories`                | Semua kategori (urut nama) + `_count.workouts`              | `200`  |
| `GET`    | `/api/categories/:id`            | Satu kategori + daftar `workouts`-nya (terbaru dulu)        | `200`  |
| `POST`   | `/api/categories`                | Tambah kategori                                             | `201`  |
| `PUT`    | `/api/categories/:id`            | Ubah kategori (boleh sebagian field)                        | `200`  |
| `PATCH`  | `/api/categories/:id`            | Ubah sebagian field kategori                                | `200`  |
| `DELETE` | `/api/categories/:id`            | Hapus kategori (ditolak `400` jika masih punya workout)     | `204`  |
| **Workout (child)** | | | |
| `GET`    | `/api/workouts`                  | Semua workout (terbaru dulu) + objek `category`             | `200`  |
| `GET`    | `/api/workouts?categoryId=1`     | Workout milik satu kategori                                 | `200`  |
| `GET`    | `/api/workouts/:id`              | Satu workout + objek `category`                             | `200`  |
| `POST`   | `/api/workouts`                  | Tambah workout (kategori harus sudah ada)                   | `201`  |
| `PUT`    | `/api/workouts/:id`              | Ubah workout (boleh sebagian field)                         | `200`  |
| `PATCH`  | `/api/workouts/:id`              | Ubah sebagian field workout                                 | `200`  |
| `DELETE` | `/api/workouts/:id`              | Hapus workout                                               | `204`  |

### 5.2 Aturan validasi (`src/middlewares/validator.js`)

**Parameter `:id`** — wajib bilangan bulat positif (`abc`, `0`, `-1`, `1.5` → `400 "ID tidak valid"`).

**Category**

| Field         | Aturan                                                        | Wajib saat POST |
| ------------- | ------------------------------------------------------------- | --------------- |
| `name`        | Teks, huruf kecil, tanpa spasi, maks. 30 karakter, unik       | ✅              |
| `label`       | Teks tidak kosong, maks. 50 karakter                          | ✅              |
| `description` | Teks (opsional)                                               | —               |

**Workout**

| Field        | Aturan                                                                        | Wajib saat POST |
| ------------ | ----------------------------------------------------------------------------- | --------------- |
| `name`       | Teks 2–50 karakter                                                            | ✅              |
| `intensity`  | Bilangan bulat 1–1000 (`12.5` atau `"12abc"` ditolak)                         | ✅              |
| `unit`       | `"set"`, `"repetisi"`, atau `"menit"`                                         | ✅              |
| `date`       | Format `YYYY-MM-DD` dan tanggal nyata (`2026-02-31` ditolak)                  | ✅              |
| `categoryId` | Bilangan bulat positif **dan** kategori harus ada di database (jika tidak → `404`) | ✅         |
| `calories`   | Angka ≥ 0 (opsional — jika tidak dikirim, dihitung otomatis oleh server)      | —               |

Untuk `PUT`/`PATCH`, hanya field yang dikirim yang divalidasi; body kosong `{}` → `400 "Tidak ada data untuk diperbarui"`.

### 5.3 Contoh request body

**`POST /api/categories`**
```json
{
  "name": "core",
  "label": "Core / Perut",
  "description": "Latihan untuk otot inti dan perut."
}
```

**`PUT /api/categories/:id`** (atau `PATCH`)
```json
{
  "label": "Core & Abs"
}
```

**`POST /api/workouts`**
```json
{
  "name": "Bench Press",
  "intensity": 4,
  "unit": "set",
  "date": "2026-12-20",
  "calories": 36,
  "categoryId": 1
}
```

**`PUT /api/workouts/:id`** (atau `PATCH`)
```json
{
  "intensity": 5,
  "date": "2026-12-21"
}
```
> Jika `intensity`, `unit`, atau `categoryId` berubah dan `calories` tidak dikirim, server menghitung ulang kalori secara otomatis.

### 5.4 Format response

Semua respons memakai bentuk yang seragam (`src/utils/response.js`).

**Sukses** — `200 OK` / `201 Created`
```json
{
  "success": true,
  "message": "Berhasil mengambil data workout",
  "data": {
    "id": 1,
    "name": "Bench Press",
    "intensity": 4,
    "unit": "set",
    "date": "2026-11-28T00:00:00.000Z",
    "calories": 36,
    "categoryId": 1,
    "createdAt": "2026-12-13T12:54:52.640Z",
    "updatedAt": "2026-12-13T12:54:52.640Z",
    "category": { "id": 1, "name": "dada", "label": "Dada" }
  }
}
```

**Sukses tanpa isi** — `204 No Content` (setelah `DELETE` berhasil): tidak ada body.

**Error validasi** — `400 Bad Request`
```json
{
  "success": false,
  "message": "Validasi gagal",
  "errors": {
    "intensity": "Intensitas harus bilangan bulat 1 hingga 1000",
    "date": "Tanggal harus format YYYY-MM-DD yang valid"
  }
}
```

**Data tidak ditemukan** — `404 Not Found`
```json
{
  "success": false,
  "message": "Workout tidak ditemukan",
  "errors": null
}
```

**Error server** — `500 Internal Server Error`
```json
{
  "success": false,
  "message": "Terjadi kesalahan pada server",
  "errors": null
}
```
> Saat `NODE_ENV=development`, field `errors` pada error non-validasi berisi pesan detail untuk debugging; pada `production` detail internal disembunyikan (`null`).

### 5.5 HTTP status codes

| Kode  | Arti                  | Kapan terjadi di API ini |
| ----- | --------------------- | ------------------------ |
| `200` | OK                    | `GET` berhasil, `PUT`/`PATCH` berhasil |
| `201` | Created               | `POST` berhasil membuat data baru |
| `204` | No Content            | `DELETE` berhasil (tanpa body) |
| `400` | Bad Request           | Validasi gagal, `:id` bukan angka, JSON rusak, body update kosong, nama kategori kembar (Prisma `P2002`), nilai terlalu panjang (`P2000`), relasi tidak valid (`P2003`), menghapus kategori yang masih punya workout |
| `404` | Not Found             | Category/Workout dengan id tersebut tidak ada, `categoryId` di body tidak ada, endpoint tidak dikenal |
| `500` | Internal Server Error | Error tak terduga di server/database (ditangkap global error handler) |

Semua error diteruskan dengan `next(error)` dari validator/controller (`try...catch`) ke **global error handler** di `src/middlewares/errorHandler.js`, yang menerjemahkannya menjadi status code dan format JSON di atas.

---

## 6. Pengujian dengan Postman

File [`postman_collection.json`](./postman_collection.json) (format **Postman Collection v2.1**) berisi **42 request** yang mencakup seluruh endpoint CRUD kedua model, skenario positif, dan skenario negatif.

| Folder | Isi |
| --- | --- |
| 1. Health Check | `GET /api` |
| 2. Category (parent) — Positif | GET semua, POST (simpan `{{categoryId}}`), GET by id, PUT, PATCH |
| 3. Workout (child) — Positif | POST dengan `{{categoryId}}` (simpan `{{workoutId}}`), GET semua, filter, GET by id, PUT, PATCH |
| 4. Category — Negatif | 8 kasus `400` + 3 kasus `404` |
| 5. Workout — Negatif | 8 kasus `400` + 6 kasus `404` (termasuk `categoryId` tidak ada) |
| 6. Hapus Data Uji | DELETE kategori yang masih dipakai (`400`) → DELETE workout (`204`) → DELETE kategori (`204`) → GET keduanya (`404`) |

**Cara import & menjalankan:**
1. Pastikan MySQL menyala dan server berjalan (`npm run dev`).
2. Buka Postman → **Import** → pilih file `postman_collection.json` di root proyek.
3. Variabel collection sudah terisi: `baseUrl = http://localhost:3000/api`; `categoryId` & `workoutId` diisi **otomatis** oleh script tes dari respons POST.
4. Klik kanan collection → **Run collection** → **Run**. Semua request berjalan berurutan dan setiap request memiliki test status code.

> **Urutan penting:** parent (Category) dibuat dulu, lalu child (Workout) memakai `categoryId`-nya; saat menghapus, child dihapus dulu baru parent. Folder 6 mengembalikan database ke kondisi semula, sehingga collection aman dijalankan berulang kali.

---

## 7. Menjalankan Frontend

Frontend Week 1 ada di folder `public/` dan **disajikan langsung oleh Express**, jadi tidak perlu server terpisah:

1. Jalankan backend: `npm run dev`
2. Buka **http://localhost:3000** di browser.

Alternatif: buka `public/index.html` dengan ekstensi **Live Server** di VS Code (mis. `http://127.0.0.1:5500`). Ini tetap berfungsi karena middleware `cors` sudah aktif di Express. Backend tetap harus berjalan di port `3000`, karena `public/src/data/api.js` memanggil `http://localhost:3000/api`.

**Yang berubah dari Week 1:**
- `public/src/data/api.js` menggantikan `state.js`: semua CRUD memakai `fetch()` + `async/await` ke REST API dan merapikan data server ke bentuk yang dipakai `render.js`.
- `public/src/app.js` menampilkan **indikator loading** setiap request berjalan (form & tombol terkunci) dan **pesan error** jika request gagal — termasuk saat server mati ("Tidak dapat terhubung ke server…"). Pesan validasi dari server tampil di bawah input yang bersangkutan.
- Data kini **permanen** di MySQL — tetap ada setelah halaman di-refresh.

---

## 8. Troubleshooting

| Gejala | Penyebab & solusi |
| --- | --- |
| `P1001: Can't reach database server` | MySQL/MAMP belum menyala atau port di `DATABASE_URL` salah (`3306` vs MAMP `8889`). |
| `P1000: Authentication failed` | User/password di `DATABASE_URL` salah (MAMP default `root`/`root`). |
| `EADDRINUSE: address already in use :::3000` | Server lain masih berjalan di port 3000. Hentikan dengan `Ctrl + C`, atau cari prosesnya: `lsof -iTCP:3000 -sTCP:LISTEN` lalu `kill <PID>`. |
| Frontend menampilkan "Tidak dapat terhubung ke server" | Backend belum dijalankan — jalankan `npm run dev`. |
| `400 Kategori masih dipakai oleh N workout` | Sesuai desain (`onDelete: Restrict`). Hapus/pindahkan workout-nya dulu. |
