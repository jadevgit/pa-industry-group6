"""Seed a small, safe set of demo data for the Soul Space app.

Run from the repo root (with MONGODB_URI / DB_NAME set, or python-starter/.env):

    python python-starter/scripts/seed_nearby.py

No real people, no real emails, no real locations, no real secrets.
Idempotent: re-running upserts by stable ids/slugs.
"""

from __future__ import annotations

import asyncio
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from dotenv import load_dotenv  # noqa: E402

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

from fastapiproject.db import get_database  # noqa: E402
from fastapiproject.geo import make_geo, normalize_area  # noqa: E402
from fastapiproject.security import hash_password  # noqa: E402
from fastapiproject.util import slugify  # noqa: E402

DEMO_PASSWORD = os.getenv("DEMO_SEED_PASSWORD", "demo-password-123")  # demo only, not a real secret

DEFAULT_AVATAR = {
    "skin": "warm",
    "hair": "short",
    "hairColor": "black",
    "eyes": "happy",
    "mouth": "smile",
    "accessory": "none",
    "expression": "smile",
    "background": "blue",
    "style": "custom",
}


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def build_demo_users() -> list[dict]:
    """Return a small youth + elderly mix. No real people/emails/locations."""
    people = [
        # youth
        dict(username="youth.maya", displayName="Maya", area="London", city="London", country="UK",
             lat=51.5074, lon=-0.1278, interests=["reading", "music"], needs=["listening", "local-activity"],
             focus=["youth"], mode="email_pal", shareEmail=True),
        dict(username="youth.sam", displayName="Sam", area="Manchester", city="Manchester", country="UK",
             lat=53.4808, lon=-2.2426, interests=["gaming", "walking"], needs=["company", "penpal"],
             focus=["youth"], mode="penpal", sharePostal=False),
        dict(username="youth.amina", displayName="Amina", area="Birmingham", city="Birmingham", country="UK",
             lat=52.4862, lon=-1.8904, interests=["art", "cooking"], needs=["local-activity"],
             focus=["youth"], mode="direct_message", joined=["local-london"]),
        # elderly
        dict(username="elder.margaret", displayName="Margaret", area="London", city="London", country="UK",
             lat=51.5155, lon=-0.1416, interests=["gardening", "reading"], needs=["listening", "penpal"],
             focus=["elderly"], mode="penpal", sharePostal=False),
        dict(username="elder.henry", displayName="Henry", area="Manchester", city="Manchester", country="UK",
             lat=53.4839, lon=-2.2446, interests=["chess", "history"], needs=["company", "email-pal"],
             focus=["elderly"], mode="email_pal", shareEmail=True),
        dict(username="elder.florence", displayName="Florence", area="Birmingham", city="Birmingham", country="UK",
             lat=52.4895, lon=-1.8982, interests=["knitting", "music"], needs=["local-activity", "listening"],
             focus=["elderly"], mode="direct_message", joined=["reading"]),
        # elderly
        dict(username="elder.grace", displayName="Grace", area="London", city="London", country="UK",
             lat=51.5138, lon=-0.0984, interests=["walking", "music"], needs=["company", "listening"],
             focus=["elderly"], mode="forum_only", joined=["local-london"]),
        # mixed
        dict(username="mixed.jules", displayName="Jules", area="London", city="London", country="UK",
             lat=51.5033, lon=-0.1195, interests=["walking", "reading"], needs=["penpal", "email-pal"],
             focus=["youth", "elderly"], mode="penpal", sharePostal=False),
    ]

    users: list[dict] = []
    ts = now_iso()
    for p in people:
        username = p["username"]
        area = normalize_area(label=p["area"], city=p["city"], region="", country=p["country"])
        # Rough coarse geo; no exact coordinates stored. No real addresses.
        geo = make_geo(p["lat"], p["lon"], precision="5km", label=p["area"], hidden=False)
        mode = p["mode"]
        contact = {
            "mode": mode,
            "allowForums": True,
            "allowDm": mode != "forum_only",
            "allowPalRequests": mode != "forum_only",
            "shareEmail": bool(p.get("shareEmail")) and mode == "email_pal",
            "sharePostal": bool(p.get("sharePostal")) and mode == "penpal",
            "postal": "",
        }
        avatar = {**DEFAULT_AVATAR, "background": "green" if "elder" in username else "blue"}
        users.append(
            {
                "_id": "demo-" + username,
                "kind": "demo",
                "username": username,
                "usernameLower": username,
                "displayName": p["displayName"],
                "email": f"demo+{username}@example.com",  # never a real email
                "passwordHash": hash_password(DEMO_PASSWORD),
                "avatar": avatar,
                "area": area,
                "geo": geo,
                "needs": p["needs"],
                "interests": p["interests"],
                "joinedForums": p.get("joined", []),
                "contact": contact,
                "lonelinessFocus": p["focus"],
                "isDemo": True,
                "createdAt": ts,
                "updatedAt": ts,
            }
        )
    return users


def build_demo_forums(users: list[dict]) -> list[dict]:
    ts = now_iso()
    first = users[0]["_id"] if users else "demo-youth.maya"
    return [
        {
            "_id": "demo-forum-london", "slug": "local-london", "name": "Local London", "kind": "local",
            "areaCell": users[0]["geo"]["cell"] if users else "", "areaLabel": "London", "topic": "",
            "description": "People in London meeting roughly.", "createdBy": first, "isDemo": True,
            "memberCount": 0, "createdAt": ts, "updatedAt": ts,
        },
        {
            "_id": "demo-forum-manchester", "slug": "local-manchester", "name": "Local Manchester", "kind": "local",
            "areaCell": "", "areaLabel": "Manchester", "topic": "", "description": "Local Manchester.",
            "createdBy": first, "isDemo": True, "memberCount": 0, "createdAt": ts, "updatedAt": ts,
        },
        {
            "_id": "demo-forum-reading", "slug": "reading", "name": "Reading", "kind": "topic", "areaCell": "",
            "areaLabel": "", "topic": "reading", "description": "Books and reading.", "createdBy": first,
            "isDemo": True, "memberCount": 0, "createdAt": ts, "updatedAt": ts,
        },
        {
            "_id": "demo-forum-gardening", "slug": "gardening", "name": "Gardening", "kind": "topic", "areaCell": "",
            "areaLabel": "", "topic": "gardening", "description": "Growing things.", "createdBy": first,
            "isDemo": True, "memberCount": 0, "createdAt": ts, "updatedAt": ts,
        },
    ]


async def seed() -> None:
    db = get_database()
    users = build_demo_users()
    forums = build_demo_forums(users)

    for u in users:
        await db["users"].update_one({"_id": u["_id"]}, {"$set": u}, upsert=True)
    for f in forums:
        await db["forums"].update_one({"_id": f["_id"]}, {"$set": f}, upsert=True)

    ts = now_iso()
    posts = [
        {"_id": "demo-post-1", "forumId": "demo-forum-london", "authorId": "demo-youth.maya",
         "body": "Hi! New here. Any reading groups nearby?", "createdAt": ts, "updatedAt": ts, "deleted": False},
        {"_id": "demo-post-2", "forumId": "demo-forum-london", "authorId": "demo-elder.margaret",
         "body": "Gardening club on Saturday. All ages welcome.", "createdAt": ts, "updatedAt": ts, "deleted": False},
        {"_id": "demo-post-3", "forumId": "demo-forum-reading", "authorId": "demo-elder.henry",
         "body": "Currently reading something lovely. Recommendations?", "createdAt": ts, "updatedAt": ts, "deleted": False},
    ]
    for p in posts:
        await db["posts"].update_one({"_id": p["_id"]}, {"$set": p}, upsert=True)

    # A few accepted pals + pending requests. Demo only.
    await db["pals"].update_one(
        {"_id": "demo-pal-1"},
        {"$set": {"_id": "demo-pal-1", "userA": "demo-elder.henry", "userB": "demo-youth.maya",
                  "kind": "email_pal", "createdAt": ts}},
        upsert=True,
    )
    await db["pal_requests"].update_one(
        {"_id": "demo-palreq-1"},
        {"$set": {"_id": "demo-palreq-1", "fromUser": "demo-youth.sam", "toUser": "demo-elder.margaret",
                  "kind": "penpal", "message": "Would love a pen pal!", "status": "pending",
                  "createdAt": ts, "updatedAt": ts}},
        upsert=True,
    )

    print(
        f"Seeded {len(users)} demo users, {len(forums)} forums, {len(posts)} posts, "
        f"1 pal, 1 pending request. Demo password: '{DEMO_PASSWORD}' (not a real secret)."
    )


if __name__ == "__main__":
    asyncio.run(seed())
