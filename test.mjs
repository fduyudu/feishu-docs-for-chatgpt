import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { Script } from "node:vm";
import site from "./worker.mjs";
const sql = new DatabaseSync(":memory:");
sql.exec(readFileSync("0000_feishu.sql", "utf8"));
const env = {
  FEISHU_VAULT_KEY: randomBytes(32).toString("base64"),
  DB: {
    prepare(q) {
      const st = sql.prepare(q);
      return {
        bind(...v) {
          return {
            first: () => st.get(...v),
            run: () => ({ meta: st.run(...v) }),
          };
        },
      };
    },
  },
};
const origin = "https://example.chatgpt.site";
function request(url, body, id = "a", from = origin) {
  const headers = { "content-type": "application/json" };
  if (id) headers["oai-authenticated-user-id"] = id;
  if (url !== "/mcp") Object.assign(headers, { origin: from, "x-docs": "1" });
  return site.fetch(
    new Request(origin + url, {
      method: "POST",
      headers,
      body: body ? JSON.stringify(body) : undefined,
    }),
    env,
  );
}
const call = async (name, args = {}, id) => {
  let r = await request(
    "/mcp",
    { id: 1, method: "tools/call", params: { name, arguments: args } },
    id,
  );
  return (await r.json()).result;
};
const read = (r) => JSON.parse(r.content[0].text);
const post = async (p) => (await request("/" + p)).json();
const doc = "ExampleDocToken123";
test("Access, tool discovery and first visit", async () => {
  assert.equal((await site.fetch(new Request(origin), env)).status, 401);
  const res = await site.fetch(
    new Request(origin, { headers: { "oai-authenticated-user-id": "a" } }),
    env,
  );
  assert.equal(res.status, 200);
  const page = await res.text();
  new Script(page.match(/<script[^>]*>([\s\S]+?)<\/script>/)[1]);
  assert.equal((await request("/status", null, "")).status, 401);
  assert.equal(
    (await request("/disconnect", null, "a", "https://other.example")).status,
    403,
  );
  assert.equal((await call("feishu_status", {}, "")).isError, true);
  assert.equal(read(await call("feishu_status")).setup, origin + "/");
  assert.equal(
    (
      await site.fetch(
        new Request("https://example.org", {
          headers: { "oai-authenticated-user-id": "a" },
        }),
        env,
      )
    ).status,
    503,
  );
  assert.equal(
    (
      await (
        await request("/mcp", { id: 1, method: "server/discover" }, "")
      ).json()
    ).result.supportedVersions[0],
    "2026-07-28",
  );
  assert.equal(
    (await (await request("/mcp", { id: 1, method: "tools/list" }, "")).json())
      .result.tools.length,
    7,
  );
  assert.equal(
    (await call("feishu_create", { title: "draft", markdown: "body" })).isError,
    true,
  );
});
test("Device login, encrypted storage, read and write with fake data, expiry, isolation, disconnect", async (t) => {
  let now = Date.now(),
    writes = 0,
    refreshed = 0,
    token = "example_test_token";
  t.mock.method(Date, "now", () => now);
  t.mock.method(globalThis, "fetch", async (url, opt) => {
    const answer = (d) => Response.json(d);
    if (url.endsWith("app/registration"))
      return answer(
        opt.body.get("action") === "begin"
          ? { user_code: "demo", device_code: "demo-123" }
          : { client_id: "example", client_secret: "example_test_secret" },
      );
    if (url.endsWith("device_authorization"))
      return answer({
        verification_uri_complete:
          "https://accounts.feishu.cn/oauth/v1/device/verify?user_code=demo",
        user_code: "demo",
        device_code: "demo-456",
      });
    if (url.endsWith("v3/token")) {
      if (opt.body.get("grant_type") === "refresh_token") {
        refreshed++;
        token = "example_test_new";
      }
      return answer({
        access_token: token,
        expires_in: 3600,
        refresh_token: "example_test_refresh",
      });
    }
    assert.equal(opt.headers.Authorization, "Bearer " + token);
    const b = opt.body ? JSON.parse(opt.body) : {};
    if (url.endsWith("/fetch"))
      return answer({
        code: 0,
        data: { document: { content: "a test line", revision_id: 1 } },
      });
    if (url.includes("/search/"))
      return answer({
        code: 0,
        data: {
          res_units: [
            {
              title_highlighted: "<em>Doc</em>",
              result_meta: { url: "https://www.feishu.cn/docx/" + doc },
            },
          ],
        },
      });
    if (url.endsWith("documents"))
      assert.equal(b.content, "<title>A &amp; B</title>\ntext");
    else if (b.command === "str_replace") assert.equal(b.pattern, "test");
    else assert.equal(b.block_id, "-1");
    writes++;
    return answer({ code: 0, data: { document: { document_id: doc } } });
  });
  assert.equal((await post("start")).step, "app");
  assert.equal(read(await call("feishu_status")).link, undefined);
  now += 8000;
  assert.equal((await post("poll")).step, "login");
  now += 8000;
  assert.equal((await post("poll")).connected, true);
  assert.equal(read(await call("feishu_status", {}, "b")).connected, false);
  assert.equal(read(await call("feishu_status")).connected, true);
  assert.equal(
    read(await call("feishu_search", { query: "doc" })).results[0].title,
    "Doc",
  );
  assert.equal(
    read(await call("feishu_read", { doc })).markdown,
    "a test line",
  );
  assert.equal(
    (
      await call("feishu_read", {
        doc: "https://untrusted.example/docx/" + doc,
      })
    ).isError,
    true,
  );
  assert.equal(
    (
      await call("feishu_replace", {
        doc,
        original: "test",
        markdown: "new",
        revision: 2,
      })
    ).isError,
    true,
  );
  assert.equal(writes, 0);
  assert.equal(
    read(await call("feishu_create", { title: "A & B", markdown: "text" }))
      .document_id,
    doc,
  );
  assert.equal(
    read(await call("feishu_append", { doc, markdown: "text" })).document_id,
    doc,
  );
  assert.equal(
    read(
      await call("feishu_replace", {
        doc,
        original: "test",
        markdown: "new",
        revision: 1,
      }),
    ).document_id,
    doc,
  );
  assert.equal(writes, 3);
  now += 3600000;
  assert.equal(read(await call("feishu_read", { doc })).revision, 1);
  assert.equal(refreshed, 1);
  const saved = JSON.stringify(sql.prepare("SELECT * FROM links").all());
  assert.ok(!/example_test|demo-|a test line|ExampleDocToken/.test(saved));
  assert.equal((await post("disconnect")).connected, false);
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM links").get().n, 0);
});
