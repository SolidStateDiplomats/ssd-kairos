import assert from "node:assert/strict";
import test from "node:test";
import { REGLES_ROBOTS, ROBOTS_BLOQUES } from "./robots.ts";

test("les robots d'indexation agressifs sont bloqués et les autres restent autorisés", () => {
  assert.deepEqual([...ROBOTS_BLOQUES], ["meta-webindexer", "meta-externalagent", "ReflectionBot", "Reflectionbot"]);
  assert.deepEqual(REGLES_ROBOTS[0], {
    userAgent: ["meta-webindexer", "meta-externalagent", "ReflectionBot", "Reflectionbot"],
    disallow: "/",
  });
  assert.deepEqual(REGLES_ROBOTS[1], { userAgent: "*", allow: "/" });
});
