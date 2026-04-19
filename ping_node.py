import asyncio
import json
import websockets

async def main():
    uri = "ws://localhost:8765"
    async with websockets.connect(uri) as ws:
        payload = {
            "cmd": "ping",
            "from": "python"
        }
        await ws.send(json.dumps(payload))
        print("[PY] sent ping")

asyncio.run(main())
