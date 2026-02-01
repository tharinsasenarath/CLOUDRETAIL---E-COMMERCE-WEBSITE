import os, json, asyncio
import redis.asyncio as redis

REDIS_URL = os.getenv("REDIS_URL", "redis://redis:6379/0")
CHANNEL = "cloudretail.events"

EVENT_LOG = []  # in-memory audit log

async def listen_events():
    r = redis.from_url(REDIS_URL, decode_responses=True)
    pubsub = r.pubsub()
    await pubsub.subscribe(CHANNEL)

    async for msg in pubsub.listen():
        if msg.get("type") != "message":
            continue

        data = json.loads(msg["data"])
        EVENT_LOG.append(data)
        print(f"[EVENT] {data['type']} {data['payload']}")

async def start_listener():
    asyncio.create_task(listen_events())
