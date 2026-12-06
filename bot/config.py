"""Настройки бота. Значения берутся из файла bot/.env — в код ничего вписывать не нужно."""
import os

from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))

BOT_TOKEN = os.getenv("BOT_TOKEN", "").strip()
WEBAPP_URL = os.getenv("WEBAPP_URL", "").strip()

if not BOT_TOKEN or BOT_TOKEN.startswith("сюда"):
    raise SystemExit("Не задан BOT_TOKEN. Скопируйте bot/.env.example в bot/.env и впишите токен от @BotFather.")

if not WEBAPP_URL.startswith("https://") or "ВАШ_" in WEBAPP_URL:
    raise SystemExit("WEBAPP_URL должен быть https-адресом вашего приложения (GitHub Pages). Впишите его в bot/.env.")
