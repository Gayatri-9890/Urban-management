import asyncio
from typing import Set
from fastapi import WebSocket

_connections: Set[WebSocket] = set()

async def register(ws: WebSocket):
    await ws.accept()
    _connections.add(ws)

def unregister(ws: WebSocket):
    try:
        _connections.remove(ws)
    except KeyError:
        pass

async def broadcast(message: dict):
    removable = []
    text = None
    try:
        import json
        text = json.dumps(message)
    except Exception:
        text = str(message)
    for ws in list(_connections):
        try:
            await ws.send_text(text)
        except Exception:
            removable.append(ws)
    for ws in removable:
        unregister(ws)
