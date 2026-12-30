"""Semua konfigurasi back-end dibaca dari environment variable.

Saat development, nilainya diambil dari backend/.env (lihat .env.example).
Variabel yang sudah ada di sistem tidak ditimpa oleh isi .env.
"""
import os
import secrets
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR/'.env')

APP_ENV = os.getenv('APP_ENV') or 'development'
if APP_ENV not in ('development', 'production'):
    raise RuntimeError('APP_ENV harus development atau production.')

if APP_ENV == 'production':
    kosong = [k for k in ('SECRET_KEY', 'DEMO_PASSWORD', 'STAFF_PASSWORD') if not os.getenv(k)]
    if kosong:
        raise RuntimeError('Isi environment variable: '+', '.join(kosong))

HOST = os.getenv('HOST') or '127.0.0.1'
PORT = int(os.getenv('PORT') or 5000)
HTTPS_ONLY = (os.getenv('HTTPS_ONLY') or '0') == '1'

# Saat development, nilai rahasia yang kosong diganti nilai acak sementara.
SECRET_KEY = os.getenv('SECRET_KEY') or secrets.token_hex(32)
DEMO_PASSWORD_ACAK = not os.getenv('DEMO_PASSWORD')
DEMO_PASSWORD = os.getenv('DEMO_PASSWORD') or secrets.token_urlsafe(10)
STAFF_PASSWORD = os.getenv('STAFF_PASSWORD') or DEMO_PASSWORD

# Hasil "npm run build" dari front-end.
FRONTEND_DIR = BASE_DIR.parent/'frontend'/'dist'
