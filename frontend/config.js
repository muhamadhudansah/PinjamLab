// Konfigurasi front-end, dibaca dari environment variable Vite (lihat .env.example).
// Semua nilai VITE_ ikut terkirim ke browser, jadi jangan isi dengan rahasia.
export const API_URL=(import.meta.env.VITE_API_URL||'/api').replace(/\/$/,'');
export const DEMO_MODE=import.meta.env.VITE_DEMO_MODE||'auto';
