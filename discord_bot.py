import os
import json
import asyncio
import discord
from discord.ext import commands
import websockets
from dotenv import load_dotenv

load_dotenv()

TOKEN = os.getenv("DISCORD_TOKEN")
WS_URI = "ws://localhost:8765"

intents = discord.Intents.default()
intents.message_content = True

bot = commands.Bot(command_prefix="!", intents=intents)

# Kết nối WebSocket tái sử dụng
_ws: websockets.WebSocketClientProtocol | None = None

# ========================================================
# GỬI LỆNH ĐẾN NODE.JS (mc_bot.js)
# ========================================================
async def send_to_mc(payload: dict) -> dict | None:
    global _ws
    try:
        if _ws is None or _ws.closed:
            _ws = await websockets.connect(WS_URI)
        await _ws.send(json.dumps(payload))
        return None
    except Exception as e:
        print(f"[WS] Lỗi gửi: {e}")
        _ws = None
        return None

# ========================================================
# BACKGROUND TASK: Lắng nghe events từ Minecraft
# ========================================================
async def ws_listener():
    global _ws
    while True:
        try:
            async with websockets.connect(WS_URI) as ws:
                _ws = ws
                print("[WS] ✅ Lắng nghe events từ mc_bot.js...")

                async for raw in ws:
                    try:
                        data = json.loads(raw)
                        event = data.get("event", "")

                        if event == "spawn":
                            print(f"[MC] ✅ {data.get('msg', 'Bot đã vào server')}")

                        elif event == "chat":
                            print(f"[MC CHAT] <{data['username']}> {data['message']}")

                        elif event == "death":
                            print("[MC] 💀 Bot đã chết!")

                        elif event == "low_health":
                            print(f"[MC] ⚠️  HP thấp: {data['hp']}/20, Food: {data['food']}/20")

                        elif event == "kicked":
                            print(f"[MC] 🚫 Bot bị kick: {data.get('reason', '')}")

                        elif event == "disconnected":
                            print(f"[MC] 🔌 {data.get('msg', 'Mất kết nối')}")
                            _ws = None

                        elif event == "status":
                            print(
                                f"[MC STATUS] HP:{data.get('hp')} Food:{data.get('food')} "
                                f"Pos:({data.get('x')},{data.get('y')},{data.get('z')}) "
                                f"Item:{data.get('held')}"
                            )

                        elif event == "pong":
                            print(f"[WS] Pong! Bot online: {data.get('online')}")

                    except Exception as parse_err:
                        print(f"[WS] Parse error: {parse_err}")

        except Exception as conn_err:
            print(f"[WS] Kết nối thất bại ({conn_err}) — thử lại sau 5s...")
            _ws = None
            await asyncio.sleep(5)


# ========================================================
# BOT EVENTS
# ========================================================
@bot.event
async def on_ready():
    print(f"✅ Discord Bot đã đăng nhập: {bot.user} (ID: {bot.user.id})")
    asyncio.create_task(ws_listener())


# ========================================================
# LỆNH DISCORD: !mc <action> [args...]
# ========================================================
@bot.command(name="mc", help="Điều khiển bot Minecraft")
async def mc(ctx: commands.Context, action: str = None, *args):
    if not action:
        await _send_help(ctx)
        return

    arg = " ".join(args) if args else None
    action = action.lower()

    # ── say ──
    if action == "say":
        if not arg:
            await ctx.send("❗ Nhập nội dung: `!mc say <nội dung>`")
            return
        await send_to_mc({"cmd": "say", "text": arg})
        await ctx.send(f"💬 Đã gửi vào Minecraft: `{arg}`")

    # ── follow ──
    elif action == "follow":
        if not arg:
            await ctx.send("❗ Nhập tên player: `!mc follow <tên>`")
            return
        await send_to_mc({"cmd": "follow", "player": arg})
        await ctx.send(f"👣 Bot đang theo **{arg}**")

    # ── stop ──
    elif action == "stop":
        await send_to_mc({"cmd": "stop"})
        await ctx.send("🛑 Bot đã dừng lại.")

    # ── wood ──
    elif action == "wood":
        await send_to_mc({"cmd": "wood"})
        await ctx.send("🌳 Bot đang đốn cây...")

    # ── mine ──
    elif action == "mine":
        await send_to_mc({"cmd": "mine"})
        await ctx.send("⛏️ Bot đang đào khoáng sản...")

    # ── farm ──
    elif action == "farm":
        await send_to_mc({"cmd": "farm"})
        await ctx.send("🌾 Bot đang thu hoạch nông sản...")

    # ── eat ──
    elif action == "eat":
        await send_to_mc({"cmd": "eat"})
        await ctx.send("🍗 Bot đang ăn...")

    # ── defend ──
    elif action == "defend":
        on = (arg != "off")
        await send_to_mc({"cmd": "defend", "on": on})
        state = "**BẬT** ⚔️" if on else "**TẮT** 🛡️"
        await ctx.send(f"Chế độ phòng thủ: {state}")

    # ── status ──
    elif action == "status":
        await send_to_mc({"cmd": "status"})
        await ctx.send("📊 Đã yêu cầu status — xem console để biết kết quả.")

    # ── goto ──
    elif action == "goto":
        parts = (arg or "").split()
        if len(parts) < 3:
            await ctx.send("❗ Dùng: `!mc goto <x> <y> <z>`")
            return
        try:
            x, y, z = float(parts[0]), float(parts[1]), float(parts[2])
        except ValueError:
            await ctx.send("❗ Tọa độ phải là số.")
            return
        await send_to_mc({"cmd": "goto", "x": x, "y": y, "z": z})
        await ctx.send(f"🧭 Bot đang đi đến `({int(x)}, {int(y)}, {int(z)})`")

    # ── ping ──
    elif action == "ping":
        await send_to_mc({"cmd": "ping"})
        await ctx.send("🏓 Đã gửi ping đến bot Minecraft — xem console.")

    # ── help / unknown ──
    else:
        await _send_help(ctx)


async def _send_help(ctx: commands.Context):
    embed = discord.Embed(
        title="🤖 Bot Minecraft — Danh Sách Lệnh",
        color=0x00FF88
    )
    embed.add_field(name="!mc say <nội dung>",      value="Nói trong Minecraft",           inline=False)
    embed.add_field(name="!mc follow <tên player>", value="Bot đi theo player",             inline=False)
    embed.add_field(name="!mc stop",                value="Dừng mọi hoạt động",             inline=False)
    embed.add_field(name="!mc wood",                value="🌳 Tự động đốn cây",             inline=False)
    embed.add_field(name="!mc mine",                value="⛏️ Tự động đào khoáng sản",      inline=False)
    embed.add_field(name="!mc farm",                value="🌾 Tự động thu hoạch nông sản",  inline=False)
    embed.add_field(name="!mc eat",                 value="🍗 Ăn thức ăn trong túi",        inline=False)
    embed.add_field(name="!mc defend [off]",        value="⚔️ Bật/tắt chế độ chiến đấu",   inline=False)
    embed.add_field(name="!mc status",              value="📊 Xem HP, food, vị trí",        inline=False)
    embed.add_field(name="!mc goto <x> <y> <z>",   value="🧭 Di chuyển đến tọa độ",        inline=False)
    embed.add_field(name="!mc ping",                value="🏓 Kiểm tra kết nối",            inline=False)
    embed.set_footer(text="In-game: gõ !lệnh trong chat Minecraft (server riêng)")
    await ctx.send(embed=embed)


# ========================================================
# KHỞI ĐỘNG
# ========================================================
bot.run(TOKEN)
