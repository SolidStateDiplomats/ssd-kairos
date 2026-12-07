import { cacheLife, cacheTag } from "next/cache";
import { VERSION_LECTURE } from "@/lib/donnees";
import { lireCorpusThemes, type CorpusThemes } from "@/lib/themes";

/** Au plus 300 s : un dépôt de la nuit apparaît sans purge manuelle. */
const REVALIDATE_S = 60;
const EXPIRE_S = 300;

export async function corpusEnCache(): Promise<CorpusThemes> {
  "use cache";
  cacheLife({ stale: REVALIDATE_S, revalidate: REVALIDATE_S, expire: EXPIRE_S });
  cacheTag(`lecture-${VERSION_LECTURE}`);
  return lireCorpusThemes();
}
