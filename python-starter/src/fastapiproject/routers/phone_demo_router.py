"""Shared demo data for the Soul Space phone app (phone-app/).

The phone app keeps its own demo features (Ada Group Chat, phone pen pals,
letters, strikes, reports...) in one small JSON document. On a laptop that
document lives in the dev server; online it lives here, so every phone that
opens /phone sees the same chats.

GET  /api/phone-demo/db  -> {"version": n, "db": {...} | null}
PUT  /api/phone-demo/db  {"baseVersion": n, "db": {...}, "force": false}
     Saves only if nobody else saved since `baseVersion` (otherwise 409, and
     the app reloads and tries again).

Demo data only: no real personal data is stored here.
"""
from __future__ import annotations

import json

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse
from pymongo.errors import DuplicateKeyError

from ..auth import get_db

router = APIRouter(prefix="/api/phone-demo", tags=["phone-demo"])

COLLECTION = "phone_demo"
DOC_ID = "shared"
MAX_BYTES = 3 * 1024 * 1024  # stays under Vercel's request size limit


@router.get("/db")
async def read_shared(db=Depends(get_db)):
    doc = await db[COLLECTION].find_one({"_id": DOC_ID})
    if not doc:
        return JSONResponse({"version": 0, "db": None}, headers={"Cache-Control": "no-store"})
    return JSONResponse(
        {"version": doc.get("version", 0), "db": json.loads(doc.get("json") or "null")},
        headers={"Cache-Control": "no-store"},
    )


@router.put("/db")
async def write_shared(request: Request, db=Depends(get_db)):
    raw = await request.body()
    if len(raw) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="Demo data is too big")
    try:
        body = json.loads(raw or b"{}")
    except ValueError:
        raise HTTPException(status_code=422, detail="Body must be JSON")

    data = json.dumps(body.get("db"))  # stored as text, so any keys are fine
    col = db[COLLECTION]

    if body.get("force"):
        doc = await col.find_one({"_id": DOC_ID}) or {}
        version = int(doc.get("version", 0)) + 1
        await col.replace_one({"_id": DOC_ID}, {"_id": DOC_ID, "version": version, "json": data}, upsert=True)
        return {"version": version}

    base = int(body.get("baseVersion") or 0)
    if base == 0:
        try:
            await col.insert_one({"_id": DOC_ID, "version": 1, "json": data})
            return {"version": 1}
        except DuplicateKeyError:
            pass
    else:
        res = await col.update_one(
            {"_id": DOC_ID, "version": base},
            {"$set": {"json": data, "version": base + 1}},
        )
        if res.matched_count == 1:
            return {"version": base + 1}

    current = await col.find_one({"_id": DOC_ID}) or {}
    return JSONResponse({"version": current.get("version", 0)}, status_code=409)
