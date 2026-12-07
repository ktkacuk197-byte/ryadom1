"""Настройки бота. Значения берутся из файла bot/.env — в код ничего вписывать не нужно."""
import os

from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))

BASE = os.path.dirname(os.path.abspath(__file__))

BOT_TOKEN = os.getenv("BOT_TOKEN", "").strip()
WEBAPP_URL = os.getenv("WEBAPP_URL", "").strip()

if not BOT_TOKEN or BOT_TOKEN.startswith("сюда"):
    raise SystemExit("Не задан BOT_TOKEN. Скопируйте bot/.env.example в bot/.env и впишите токен от @BotFather.")

if not WEBAPP_URL.startswith("https://") or "ВАШ_" in WEBAPP_URL:
    raise SystemExit("WEBAPP_URL должен быть https-адресом вашего приложения (GitHub Pages). Впишите его в bot/.env.")

# ---------- оплата (необязательно: без этого бот просто открывает приложение) ----------
PAYMENT_PROVIDER_TOKEN = os.getenv("PAYMENT_PROVIDER_TOKEN", "").strip()   # из @BotFather → Payments
CURRENCY = os.getenv("CURRENCY", "RUB").strip().upper()
FEE_PERCENT = int(os.getenv("FEE_PERCENT", "10"))                           # наценка, % (как feePercent в js/config.js)
ADMIN_ID = int(os.getenv("ADMIN_ID") or 0)                                  # ваш Telegram ID — сюда приходят уведомления
DEMO_PAYMENTS = os.getenv("DEMO_PAYMENTS", "0") == "1"                      # 1 = имитация оплаты для проверки
FIREBASE_KEY = os.path.join(BASE, os.getenv("FIREBASE_KEY", "serviceAccountKey.json").strip())
