/** Fraîcheur des fiches mises en cache. La publication purge le tag `lecture-${VERSION_LECTURE}`. */
export const FRAICHEUR_FICHES = { stale: 300, revalidate: 3600, expire: 86400 } as const;
