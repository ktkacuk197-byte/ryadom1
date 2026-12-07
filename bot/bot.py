"""Telegram-бот, который открывает мини-приложение «Рядом».

Запуск:  python bot.py   (из папки bot, после установки зависимостей — см. README.md)
"""
import asyncio
import logging

from aiogram import Bot, Dispatcher
from aiogram.filters import Command, CommandStart
from aiogram.types import (
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    MenuButtonWebApp,
    Message,
    WebAppInfo,
)

import payments
from config import BOT_TOKEN, WEBAPP_URL

dp = Dispatcher()
dp.include_router(payments.router)

WELCOME = (
    "Привет! 👋\n\n"
    "«Рядом» — это аренда вещей у соседей по дому.\n"
    "• Сдавайте то, чем редко пользуетесь\n"
    "• Берите на время то, что нужно здесь и сейчас\n\n"
    "Нажмите кнопку ниже, чтобы открыть приложение."
)


def open_app_keyboard() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [InlineKeyboardButton(text="🏘️ Открыть «Рядом»", web_app=WebAppInfo(url=WEBAPP_URL))]
        ]
    )


@dp.message(CommandStart())
async def cmd_start(message: Message) -> None:
    await message.answer(WELCOME, reply_markup=open_app_keyboard())


@dp.message(Command("help"))
async def cmd_help(message: Message) -> None:
    await message.answer(
        "Это бот для аренды вещей у соседей. Нажмите «Открыть» рядом с полем ввода "
        "или отправьте /start, чтобы открыть приложение.",
        reply_markup=open_app_keyboard(),
    )


async def main() -> None:
    logging.basicConfig(level=logging.INFO)
    bot = Bot(token=BOT_TOKEN)

    # Кнопка «Открыть» рядом с полем ввода сообщения у всех пользователей
    await bot.set_chat_menu_button(
        menu_button=MenuButtonWebApp(text="Открыть", web_app=WebAppInfo(url=WEBAPP_URL))
    )

    if payments.setup():
        payments.listen(bot, asyncio.get_running_loop())

    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
