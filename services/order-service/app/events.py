import os, json
from datetime import datetime, timezone
import redis.asyncio as redis

REDIS_URL = os.getenv("REDIS_URL", "redis://redis:6379/0")

CHANNEL = "cloudretail.events"

async def publish_event(event_type: str, payload: dict):
    r = redis.from_url(REDIS_URL, decode_responses=True)
    event = {
        "type": event_type,
        "ts": datetime.now(timezone.utc).isoformat(),
        "payload": payload,
    }
    await r.publish(CHANNEL, json.dumps(event))
    await r.close()
