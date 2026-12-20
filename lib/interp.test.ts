import assert from "node:assert/strict";
import test from "node:test";
import { htmlInterp, sansInterp, segmenterInterp } from "./interp.ts";

test("une interprétation au milieu du texte est isolée", () => {
  assert.deepEqual(segmenterInterp("Fait. {interp}Lecture.{/interp} Suite."), [
    { type: "texte", texte: "Fait. " },
    { type: "interp", texte: "Lecture." },
    { type: "texte", texte: " Suite." },
  ]);
});

test("plusieurs interprétations se suivent dans le même paragraphe", () => {
  assert.deepEqual(segmenterInterp("{interp}Une.{/interp} puis {interp}deux.{/interp}"), [
    { type: "interp", texte: "Une." },
    { type: "texte", texte: " puis " },
    { type: "interp", texte: "deux." },
  ]);
});

test("une balise orpheline ou imbriquée disparaît sans être affichée", () => {
  assert.equal(sansInterp("{interp}sans fermeture"), "sans fermeture");
  assert.equal(sansInterp("avant{/interp} après"), "avant après");
  assert.equal(sansInterp("{interp}a{interp}b{/interp}"), "ab");
  assert.equal(sansInterp("{interp}{/interp}"), "");
  assert.equal(htmlInterp("{interp}oui{/interp}").includes("{interp}"), false);
  assert.equal(htmlInterp("{interp}oui{/interp}"), "oui");
  assert.equal(htmlInterp("a < b"), "a &lt; b");
  assert.equal(htmlInterp("{interp}oui{/interp}").includes("interp"), false);
  assert.equal(htmlInterp("{interp}oui{/interp}").includes("Interprétation"), false);
});
