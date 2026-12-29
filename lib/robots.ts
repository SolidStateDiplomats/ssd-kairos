export const ROBOTS_BLOQUES = ["meta-webindexer", "meta-externalagent", "ReflectionBot", "Reflectionbot"] as const;

export const REGLES_ROBOTS = [
  { userAgent: [...ROBOTS_BLOQUES], disallow: "/" },
  { userAgent: "*", allow: "/" },
] as const;
