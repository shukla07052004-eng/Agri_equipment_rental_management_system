import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const source = await readFile(new URL("../lib/sendWhatsapp.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function service(responses = [], overrides = {}) {
  const calls = [];
  const commonJsModule = { exports: {} };
  const env = {
    META_WHATSAPP_ACCESS_TOKEN: "test-token",
    META_WHATSAPP_PHONE_NUMBER_ID: "123456",
    META_GRAPH_API_VERSION: "v27.0",
    WHATSAPP_ADMIN_PHONE: "+919876543210",
    ...overrides,
  };
  vm.runInNewContext(compiled, {
    module: commonJsModule,
    exports: commonJsModule.exports,
    process: { env },
    AbortSignal,
    console: { error() {} },
    async fetch(url, options) {
      calls.push({ url, options, payload: JSON.parse(options.body) });
      const next = responses.shift() ?? { status: 200, body: { messages: [{ id: "wamid.test" }] } };
      return { ok: next.status < 400, status: next.status, json: async () => next.body };
    },
  });
  return { ...commonJsModule.exports, calls };
}

test("sends text through the Graph messages endpoint", async () => {
  const api = service();
  const result = await api.sendWhatsAppMessage("whatsapp:+91 9876543210", " Hello ");
  assert.equal(result.id, "wamid.test");
  assert.equal(api.calls[0].url, "https://graph.facebook.com/v27.0/123456/messages");
  assert.deepEqual(api.calls[0].payload, {
    messaging_product: "whatsapp", to: "919876543210", type: "text", text: { body: "Hello" },
  });
});

test("sends the Meta test template to the configured number", async () => {
  const api = service();
  await api.sendWhatsAppTestTemplate();
  assert.equal(api.calls[0].payload.template.name, "hello_world");
  assert.equal(api.calls[0].payload.to, "919876543210");
});

test("uses an optional approved template when the service window is closed", async () => {
  const api = service([{ status: 400, body: { error: { code: 131047 } } }], {
    META_WHATSAPP_TEMPLATE_NAME: "dharti_update",
  });
  await api.sendWhatsAppMessage("+919876543210", "Booking changed");
  assert.equal(api.calls.length, 2);
  assert.equal(api.calls[1].payload.template.name, "dharti_update");
  assert.equal(api.calls[1].payload.template.components[0].parameters[0].text, "Booking changed");
});

test("rejects missing configuration and reports provider errors", async () => {
  await assert.rejects(service([], { META_WHATSAPP_ACCESS_TOKEN: "" }).sendWhatsAppMessage("+919876543210", "Hi"));
  await assert.rejects(service().sendWhatsAppMessage("", "Hi"));
  await assert.rejects(service().sendWhatsAppMessage("+919876543210", " "));
  const api = service([{ status: 400, body: { error: { code: 131047 } } }]);
  await assert.rejects(api.sendWhatsAppMessage("+919876543210", "Hi"), /window is closed/);
});
