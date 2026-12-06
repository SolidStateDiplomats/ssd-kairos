/** Vrai seulement si le serveur de test a demandé les exemples fictifs. */
export function exemplesActifs(): boolean {
  const nom = ["NEXT_PUBLIC", "KAIROS_MOCK"].join("_");
  return process.env[nom] === "1";
}
