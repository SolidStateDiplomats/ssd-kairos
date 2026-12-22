import assert from "node:assert/strict";
import test from "node:test";
import { lireSujet, lireThemes } from "./lecture-fiches.ts";

const ID = "de0f2681-7b76-435a-ad4b-2cc3b4f9a959";

function preparerEnv() {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://exemple.test";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "cle-test";
}

test("une réponse 200 sans ligne donne null ou une liste vide", async () => {
  preparerEnv();
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response("[]", { status: 200, headers: { "content-range": "*/0" } });
  try {
    assert.equal(await lireSujet(ID), null);
    assert.deepEqual(await lireThemes(), []);
  } finally {
    globalThis.fetch = original;
  }
});

test("un UUID invalide ou un 400 22P02 donne null sans lever d'erreur", async () => {
  preparerEnv();
  const original = globalThis.fetch;
  let appels = 0;
  globalThis.fetch = async () => {
    appels += 1;
    return new Response(JSON.stringify({ code: "22P02", message: "invalid input syntax for type uuid" }), { status: 400 });
  };
  try {
    assert.equal(await lireSujet("inexistant"), null);
    assert.equal(appels, 0);
    assert.equal(await lireSujet(ID), null);
    assert.equal(appels, 1);
  } finally {
    globalThis.fetch = original;
  }
});

test("un 500 ou un code 57014 est relancé puis lève une erreur", async () => {
  preparerEnv();
  const original = globalThis.fetch;
  let appels = 0;
  globalThis.fetch = async () => {
    appels += 1;
    return new Response(JSON.stringify({ code: "57014", message: "canceling statement due to statement timeout" }), { status: 500 });
  };
  try {
    await assert.rejects(() => lireSujet(ID), /Lecture Supabase impossible \(500 57014\)/);
    assert.equal(appels, 3);
  } finally {
    globalThis.fetch = original;
  }
});

test("une erreur réseau est relancée puis lève une erreur", async () => {
  preparerEnv();
  const original = globalThis.fetch;
  let appels = 0;
  globalThis.fetch = async () => {
    appels += 1;
    throw new TypeError("fetch failed");
  };
  try {
    await assert.rejects(() => lireThemes(), /Lecture Supabase impossible \(réseau\)/);
    assert.equal(appels, 3);
  } finally {
    globalThis.fetch = original;
  }
});

test("une configuration absente lève une erreur explicite", async () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  try {
    await assert.rejects(() => lireSujet(ID), /Configuration Supabase absente/);
  } finally {
    if (url) process.env.NEXT_PUBLIC_SUPABASE_URL = url;
    if (cle) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = cle;
  }
});
