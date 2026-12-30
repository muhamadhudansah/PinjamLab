# PinjamLab

Aplikasi peminjaman alat laboratorium untuk tugas Komputasi Awan dan Terdistribusi. Data hanya contoh dan disimpan di memori, sehingga kembali ke awal saat server dimulai ulang.

- Aplikasi: https://pinjamlab-frontend.vercel.app
- Kode: https://github.com/muhamadhudansah/PinjamLab

## Penerapan Twelve-Factor App

| Prinsip | Penerapan |
|---|---|
| Codebase | Satu repositori Git untuk front-end dan back-end. Kode yang sama dipakai di komputer developer dan di Vercel. |
| Dependencies | Back-end: `backend/conda.yaml` (lingkungan Conda) dan `backend/requirements.txt` (paket pip). Front-end: `frontend/package.json` dan `package-lock.json`. |
| Config | Semua pengaturan dibaca dari environment variable. Contohnya ada di `.env.example`. File `.env` tidak masuk Git. |

## Struktur

```
backend/
  app.py             API Flask
  config.py          membaca environment variable
  conda.yaml         lingkungan Conda
  requirements.txt   paket pip yang dipakai conda.yaml
  .env.example       contoh konfigurasi
  test_api.py        tes API
frontend/
  index.html, profil.html, *.js, style.css
  config.js          membaca environment variable VITE_
  package.json       dependensi JavaScript
  package-lock.json  versi yang dikunci
  .env.example       contoh konfigurasi
  vercel.json        pengaturan build di Vercel
```

## Menjalankan di komputer (Windows PowerShell)

Butuh Conda (Miniforge, Miniconda, atau Anaconda) dan Node.js 20.19, 22.12, atau lebih baru.

Terminal 1 (Anaconda Prompt atau Miniforge Prompt), back-end:

```powershell
cd backend
conda env create -f conda.yaml
conda activate pinjamlab
copy .env.example .env
python app.py
```

Terminal 2, front-end:

```powershell
cd frontend
npm ci
copy .env.example .env
npm run dev
```

Buka alamat yang muncul di terminal 2, biasanya http://localhost:5173. Masuk dengan PT01 (petugas) atau 001 (mahasiswa). Kata sandinya muncul di terminal 1, atau isi sendiri lewat `DEMO_PASSWORD` di `backend/.env`.

Jika `conda.yaml` atau `requirements.txt` berubah, jalankan `conda env update -f conda.yaml --prune`. Di Linux atau macOS, ganti `copy` dengan `cp`.

Tanpa Conda, gunakan virtual environment: `py -m venv .venv`, lalu `.\.venv\Scripts\python.exe -m pip install -r requirements.txt`.

## Environment variable

| Variabel | Bagian | Kegunaan |
|---|---|---|
| `APP_ENV` | back-end | `development` atau `production` |
| `HOST`, `PORT` | back-end | Alamat dan port server |
| `SECRET_KEY` | back-end | Kunci cookie sesi. Wajib saat production |
| `DEMO_PASSWORD`, `STAFF_PASSWORD` | back-end | Kata sandi akun contoh. Wajib saat production |
| `HTTPS_ONLY` | back-end | `1` jika aplikasi dibuka lewat HTTPS |
| `VITE_API_URL` | front-end | Alamat API |
| `VITE_DEMO_MODE` | front-end | `true`, `false`, atau `auto` |
| `API_PROXY_TARGET` | front-end | Alamat Flask untuk `npm run dev` |

## Tes

```powershell
cd backend
conda activate pinjamlab
python test_api.py
```

## Batasan

Vercel hanya menjalankan front-end, sehingga versi di sana memakai data demo di browser. Server Flask bawaan hanya untuk development. Jangan unggah `.env`, `.venv`, `node_modules`, atau berkas kunci ke GitHub.
