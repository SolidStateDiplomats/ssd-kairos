const base = (process.env.KAIROS_BASE ?? "https://ssd-kairos.vercel.app").replace(/\/$/, "");
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
const parallele = 2;

if (!supabase || !cle) {
  console.error("NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY sont requis.");
  process.exit(1);
}

async function lireVue(chemin) {
  const lignes = [];
  for (let offset = 0; offset < 20000; offset += 1000) {
    const reponse = await fetch(`${supabase}${chemin}&limit=1000&offset=${offset}`, {
      headers: { apikey: cle, Authorization: `Bearer ${cle}`, Accept: "application/json" },
    });
    if (!reponse.ok) throw new Error(`Lecture REST impossible (${reponse.status}).`);
    const page = await reponse.json();
    if (!Array.isArray(page)) throw new Error("Réponse REST illisible.");
    lignes.push(...page);
    if (page.length < 1000) break;
  }
  return lignes;
}

function percentile(valeurs, p) {
  if (valeurs.length === 0) return null;
  const tries = [...valeurs].sort((a, b) => a - b);
  const index = Math.min(tries.length - 1, Math.max(0, Math.ceil((p / 100) * tries.length) - 1));
  return tries[index];
}

async function chauffer(chemins) {
  const durees = [];
  let ok = 0;
  let erreurs = 0;
  let curseur = 0;
  async function ouvrier() {
    while (curseur < chemins.length) {
      const index = curseur;
      curseur += 1;
      const chemin = chemins[index];
      const debut = Date.now();
      try {
        const reponse = await fetch(`${base}${chemin}`, { redirect: "follow", signal: AbortSignal.timeout(30000) });
        await reponse.arrayBuffer();
        durees.push(Date.now() - debut);
        if (reponse.status === 200) ok += 1;
        else if (reponse.status >= 500) erreurs += 1;
        else erreurs += 1;
      } catch {
        durees.push(Date.now() - debut);
        erreurs += 1;
      }
    }
  }
  await Promise.all(Array.from({ length: parallele }, () => ouvrier()));
  return { ok, erreurs, durees, total: chemins.length };
}

const themes = await lireVue("/rest/v1/v_theme_fiche?select=theme_id&order=theme_id.asc");
const sujets = await lireVue("/rest/v1/v_sujet?select=sujet_id&order=sujet_id.asc");
const chemins = [
  "/",
  "/explorer",
  ...themes.flatMap((ligne) => {
    const id = ligne.theme_id;
    return typeof id === "string" ? [`/themes/${id}`, `/themes/${id}?recit=1&etape=1`] : [];
  }),
  ...sujets.flatMap((ligne) => (typeof ligne.sujet_id === "string" ? [`/sujets/${ligne.sujet_id}`] : [])),
];

console.log(`pages ${chemins.length}`);
const premier = await chauffer(chemins);
console.log(`passe1 200=${premier.ok} erreurs=${premier.erreurs}`);
const second = await chauffer(chemins);
const mediane = percentile(second.durees, 50);
const p95 = percentile(second.durees, 95);
console.log(`passe2 200=${second.ok} 500=${second.erreurs} mediane_ms=${mediane} p95_ms=${p95}`);
if (second.erreurs > 0) process.exitCode = 1;
