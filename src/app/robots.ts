import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/browse", "/how-it-works", "/u/"],
      disallow: [
        "/admin",
        "/dashboard",
        "/onboarding",
        "/bookings",
        "/credits",
        "/session",
        "/offerings/new",
      ],
    },
  };
}
