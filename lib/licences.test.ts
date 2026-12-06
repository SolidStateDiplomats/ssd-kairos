import assert from "node:assert/strict";
import test from "node:test";
import { fragmentsSource, humaniserLicencesDansTexte, libelleLicence, licenceDejaEcrite } from "./licences.ts";

test("les codes de licence deviennent des libellés", () => {
  assert.equal(libelleLicence("domaine_public"), "Domaine public");
  assert.equal(libelleLicence("cc_by_4_0"), "CC BY 4.0");
  assert.equal(libelleLicence("CC BY 4.0"), "CC BY 4.0");
  assert.equal(libelleLicence("cc-by-sa_4_0"), "CC BY-SA 4.0");
  assert.equal(libelleLicence("CC BY-SA IGO 3.0"), "CC BY-SA IGO 3.0");
  assert.equal(libelleLicence("licence_inconnue"), "Licence inconnue");
  assert.equal(libelleLicence("  "), null);
  assert.equal(
    humaniserLicencesDansTexte("licence : domaine_public — CC_BY_4_0"),
    "licence : Domaine public — CC BY 4.0",
  );
  assert.equal(licenceDejaEcrite("Auteur — licence : domaine_public — https://exemple.org", "domaine_public"), true);
  assert.equal(licenceDejaEcrite("Auteur, édition critique.", "domaine_public"), false);
});

test("les liens DOI et UNESCO deviennent des libellés courts", () => {
  const fragments = fragmentsSource(
    "licence : domaine_public — https://doi.org/10.1038/s41597-025-04516-9 — https://whc.unesco.org/en/list/88",
  );
  assert.deepEqual(
    fragments.filter((fragment) => fragment.type === "lien"),
    [
      { type: "lien", href: "https://doi.org/10.1038/s41597-025-04516-9", libelle: "doi:10.1038/…" },
      { type: "lien", href: "https://whc.unesco.org/en/list/88", libelle: "Fiche UNESCO" },
    ],
  );
  assert.equal(fragments.some((fragment) => fragment.type === "texte" && fragment.texte.includes("domaine_public")), false);
});
