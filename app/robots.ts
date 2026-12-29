import type { MetadataRoute } from "next";
import { ROBOTS_BLOQUES } from "@/lib/robots";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: [...ROBOTS_BLOQUES], disallow: "/" },
      { userAgent: "*", allow: "/" },
    ],
  };
}
