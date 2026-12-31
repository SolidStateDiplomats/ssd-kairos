/** Lectures Supabase simultanées par instance. Assez bas pour 10 connexions PostgREST. */
export const LECTURES_SIMULTANEES_MAX = 4;

/** Budget d'une lecture, essais et attentes compris. */
export const BUDGET_LECTURE_MS = 12_000;

const BASES_RELANCE_MS = [400, 1200, 3000] as const;

let actifs = 0;
const attente: Array<() => void> = [];

export function delaiRelanceMs(essai: number, alea = Math.random()): number {
  const base = BASES_RELANCE_MS[Math.min(Math.max(essai, 0), BASES_RELANCE_MS.length - 1)] ?? 3000;
  const jitter = Math.floor(Math.max(0, Math.min(1, alea)) * base * 0.25);
  return base + jitter;
}

export function budgetRestantMs(debutMs: number, maintenant = Date.now(), budget = BUDGET_LECTURE_MS): number {
  return budget - (maintenant - debutMs);
}

export function peutRelancer(debutMs: number, delaiMs: number, maintenant = Date.now(), budget = BUDGET_LECTURE_MS): boolean {
  return budgetRestantMs(debutMs, maintenant, budget) > delaiMs + 250;
}

export async function avecLimiteLecture<T>(travail: () => Promise<T>): Promise<T> {
  if (actifs >= LECTURES_SIMULTANEES_MAX) {
    await new Promise<void>((resoudre) => attente.push(resoudre));
  } else {
    actifs += 1;
  }
  try {
    return await travail();
  } finally {
    const suivant = attente.shift();
    if (suivant) suivant();
    else actifs -= 1;
  }
}

export function lecturesActives(): number {
  return actifs;
}
