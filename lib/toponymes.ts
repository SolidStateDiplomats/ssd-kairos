/**
 * Choix d'affichage des fiches de lieu, décidé hors du schéma.
 * On remplace d'abord le nom, puis on retire. Une fiche hors des deux listes reste visible.
 */

const ANCIEN = [
  "f5ae1b13-d179-417e-9066-cb885068ab61",
  "d60e64e7-9e40-4706-b8cf-a63c93f379b4",
  "a5e42846-4ea2-411b-bff7-31951f82af34",
  "04b379ce-cea9-4d47-a958-3e5d1483b758",
  "09a46870-5d52-40ad-a6ad-df4ca291e817",
  "d3fb8d96-1eaf-41a7-9a95-5cd6247c2fff",
  "126e95e8-cd4b-4919-99cb-e3f614689b2e",
  "948b2ae1-5eaf-4bec-9a32-7800f92fd5d3",
  "9e4977b3-f165-4e96-8b73-96d984d74a90",
  "94f9a1bf-8f24-4965-8f69-de7d0708a9cf",
  "f177d395-b63b-45ab-91af-814ec6989942",
  "3367dd7a-7bf6-46b8-b344-466bc0d4467d",
  "b225fe87-2fd7-4a53-a0af-3222ebbb0782",
  "4af1645d-75f7-40bf-92d1-b5e70ca028b3",
  "41d4e369-a376-4d66-979e-f0fcb1ffd52c",
  "d2eb5035-1d16-4146-8dbb-a262324511e6",
  "f46d68a4-e3d9-445f-9ab4-2ee40a0291c4",
  "0cc2226c-a148-4d7b-9e6a-c65d0f476bfb",
  "3a53f379-708f-4180-a8ea-da523c233242",
  "9d73d2e7-24f3-4a2a-82e4-c5736ce95f3b",
  "2756fae5-feeb-43dd-9cd1-fa9639b9685e",
  "724409fc-c911-4f91-b0ff-5e10b1195e22",
  "41c6c3b8-2ab3-4d96-8ff7-df848953307c",
  "41a2c20f-4bdc-4829-8fd9-df3248ce0d03",
  "f37d81a0-1254-49e6-abd1-d656304b8488",
  "a7f9525f-cb45-4ba5-87a2-31ed10b4e787",
  "41c0e982-375e-46db-a29c-6f2b1ab35d20",
  "fc379dec-61a4-489b-a0a6-ea76a6eba8b5",
  "dc438ae7-ba48-4137-9c36-2a9762439f2c",
  "442f9bc2-259b-402d-88f6-fa7308d0cb5f",
  "74de2a6e-f430-4491-9f21-a8fe0cd0da90",
  "ae535b21-a62c-4498-bba4-e3e36fc6a7ee",
  "8dde4fe5-447a-418b-a922-17ca242c20ed",
  "c50275a3-6876-4f98-8bd5-5d4c46e87bb4",
  "2930aa97-9931-475e-9c17-9246814886b2",
  "c96c8911-2182-4d6f-b226-995eb64643c0",
  "2d0321ab-7725-4963-8105-16d19767c96d",
  "ee6c5058-502b-465e-af9f-9a09c6d0bf8f",
  "474ebe4b-311e-48d0-8a06-88d2dfb5c04c",
  "f6872ae7-a209-443a-8867-fdf1f4830b4d",
  "f3c32bd6-51c1-41c0-bb41-c6ead705ff61",
  "2a53ac24-56cb-48a5-9311-97987643ea24",
  "3b17bc69-9e9f-4000-8db3-3c80a7635ac0",
  "79b14c67-8428-4d61-b9bc-ed53ebca167d",
  "e17e1625-93cf-4074-be60-f56b6eeec913",
  "ffbfc572-34a7-4a5f-8867-589f74d6b95c",
  "eced91f7-c1a0-486f-ac36-adb848769f00",
  "9b94b289-1971-4a18-9fca-fb471cdf34b3",
  "f52202f6-86f2-4732-8407-7bbf6f0d922d",
  "0926401f-27a3-43dd-a6a7-556f68693c1a",
  "866aac33-2e66-4e87-ba38-912bb7672310",
  "716965d7-3bcb-4a03-88bc-6a1893731006",
  "1acf5f6b-8e97-40ae-b61c-904d417be8cc",
  "c03db4af-ae2a-4f2f-a302-365cfc367ed2",
  "05a07eeb-a240-4245-a806-546c6167ba83",
  "c58dfdc2-4e3b-4d3f-8e05-e6a73f821862",
  "b3c09c25-f139-4038-9707-11cdb805b1ca",
  "81d4e891-ea77-4a07-a1df-411cc908d3b1",
  "b6ee3d5c-0d91-47cd-87d9-a430c1592872",
  "6c7f4b3f-f8b0-4594-88dd-5d7b367fda2d",
  "d0b2e60c-3aff-4755-9692-e404f7419947",
  "9e3f9b34-88e2-4f76-be6b-9099de40c51e",
  "95d7fd8e-2955-4348-895d-9f641d930218",
  "49c4b924-8d30-42d9-a2c3-04c564cd7c8d",
] as const;

const MASQUER = [
  "cbab343e-e413-448b-afd0-3b7988f3c08a",
  "8481c1f1-9e0d-4413-aabf-a242cc8b4ce4",
  "ceaf2784-5715-4bd2-828b-c221f97f352a",
  "b1fc0135-a279-4ce8-b664-30541b0ebf99",
  "ce38cbb5-f0cb-4bea-9eb0-3c54420992c9",
  "5ade4791-6beb-4d66-ba30-3551f039ee99",
  "e57ee9c0-32b2-4e1e-8b0a-ffb24f9d88f4",
] as const;

const FICHES_ANCIENNES = new Set<string>(ANCIEN);
const FICHES_MASQUEES = new Set<string>(MASQUER);

export const NOMBRE_FICHES_ANCIENNES = ANCIEN.length;
export const NOMBRE_FICHES_MASQUEES = MASQUER.length;

/** Retire un suffixe « (GeoNames) » ou « (Pleiades …) ». Une parenthèse historique reste. */
export function nomSourceNettoye(nomSource: string | null | undefined): string | null {
  const brut = nomSource?.replace(/\s*\((?:GeoNames|Pleiades)\b[^)]*\)/gi, " ").replace(/\s+/g, " ").trim() ?? "";
  return brut || null;
}

/**
 * Nom à afficher, ou null si la fiche est retirée.
 * Ancien : `nom_source` nettoyé. Masquée : rien. Sinon le nom déjà publié.
 */
export function nomDeFiche(entree: {
  ficheId: string | null;
  nomCourant: string | null;
  nomSource: string | null;
}): string | null {
  const id = entree.ficheId?.trim().toLowerCase() ?? "";
  if (id && FICHES_MASQUEES.has(id)) return null;
  if (id && FICHES_ANCIENNES.has(id)) return nomSourceNettoye(entree.nomSource) ?? entree.nomCourant;
  return entree.nomCourant;
}
