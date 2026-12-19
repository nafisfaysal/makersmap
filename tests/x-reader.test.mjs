import assert from "node:assert/strict";
import test from "node:test";
import { selectReader, requestReader } from "../lib/x-reader.ts";

test("the importer keeps the host and key together and preserves the sweep cursor", async (t) => {
  const env = { BLIPBIRD_API_KEY: " new ", TWITTERAPI_IO_KEY: "old" };
  const reader = selectReader((name) => env[name]);
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    calls.push(url);
    assert.equal(url.origin, "https://api.blipbird.com");
    assert.equal(new Headers(init.headers).get("x-api-key"), "new");
    assert.equal(init.redirect, "error");
    return Response.json({ tweets: [] });
  });
  await requestReader(reader, "/twitter/tweet/advanced_search", { query: "intro & jobs", cursor: "a+b=" });
  await requestReader(reader, "/twitter/tweets", { tweet_ids: "1,2" });
  await requestReader(reader, "/twitter/user/info", { userName: "demo" });
  assert.equal(calls[0].searchParams.get("cursor"), "a+b=");
  assert.equal(calls[0].searchParams.get("query"), "intro & jobs");
  assert.equal(calls.length, 3);
});

test("blank keys fall through without sending a key to another host", async (t) => {
  assert.equal(selectReader(() => undefined), null);
  const reader = selectReader((name) => name === "BLIPBIRD_API_KEY" ? " " : "old");
  const fetch = t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url.origin, "https://api.twitterapi.io");
    assert.equal(new Headers(init.headers).get("x-api-key"), "old");
    return new Response(null, { status: 410 });
  });
  assert.equal((await requestReader(reader, "/twitter/tweets", {})).status, 410);
  assert.equal(fetch.mock.callCount(), 1);
});
