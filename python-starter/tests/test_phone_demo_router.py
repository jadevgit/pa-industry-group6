import pytest
from httpx import ASGITransport, AsyncClient
from pymongo.errors import DuplicateKeyError

from fastapiproject.auth import get_db
from fastapiproject.main import app


class FakeResult:
    def __init__(self, matched):
        self.matched_count = matched


class FakeCollection:
    def __init__(self):
        self.doc = None

    async def find_one(self, query):
        return dict(self.doc) if self.doc and self.doc["_id"] == query["_id"] else None

    async def insert_one(self, doc):
        if self.doc:
            raise DuplicateKeyError("dup")
        self.doc = dict(doc)

    async def update_one(self, query, update):
        if self.doc and self.doc["_id"] == query["_id"] and self.doc["version"] == query["version"]:
            self.doc.update(update["$set"])
            return FakeResult(1)
        return FakeResult(0)

    async def replace_one(self, query, doc, upsert=False):
        self.doc = dict(doc)


class FakeDb(dict):
    def __missing__(self, key):
        self[key] = FakeCollection()
        return self[key]


@pytest.fixture
def client():
    db = FakeDb()
    app.dependency_overrides[get_db] = lambda: db
    yield AsyncClient(transport=ASGITransport(app=app), base_url="http://test")
    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_empty_then_save_and_read(client):
    async with client as c:
        r = await c.get("/api/phone-demo/db")
        assert r.json() == {"version": 0, "db": None}
        r = await c.put("/api/phone-demo/db", json={"baseVersion": 0, "db": {"users": [{"_id": "a.b", "name": "Julia"}]}})
        assert r.json() == {"version": 1}
        r = await c.get("/api/phone-demo/db")
        assert r.json()["version"] == 1
        assert r.json()["db"]["users"][0]["name"] == "Julia"


@pytest.mark.asyncio
async def test_stale_save_is_refused(client):
    async with client as c:
        await c.put("/api/phone-demo/db", json={"baseVersion": 0, "db": {"n": 1}})
        await c.put("/api/phone-demo/db", json={"baseVersion": 1, "db": {"n": 2}})
        r = await c.put("/api/phone-demo/db", json={"baseVersion": 1, "db": {"n": 3}})
        assert r.status_code == 409
        assert r.json()["version"] == 2
        r = await c.put("/api/phone-demo/db", json={"baseVersion": 0, "db": {"n": 4}})
        assert r.status_code == 409


@pytest.mark.asyncio
async def test_force_reset(client):
    async with client as c:
        await c.put("/api/phone-demo/db", json={"baseVersion": 0, "db": {"n": 1}})
        r = await c.put("/api/phone-demo/db", json={"force": True, "db": None})
        assert r.json() == {"version": 2}
        assert (await c.get("/api/phone-demo/db")).json() == {"version": 2, "db": None}
