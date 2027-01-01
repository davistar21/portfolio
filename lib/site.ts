// One place for the site's public identity, used by metadata, robots and sitemap.
export const SITE_URL = "https://www.eyitayo.tech";
export const SITE_NAME = "Eyitayo Obembe";
export const SITE_TITLE = "Eyitayo Obembe | Software Engineer";
export const SITE_DESCRIPTION =
  "Eyitayo Obembe is a software engineer building full-stack web apps and AI products with TypeScript, Next.js, React, Node.js and Python.";
export const OG_IMAGE = `${SITE_URL}/og-image.png`;

/** The generated share image for a route (see app/og/[...path]/route.ts). */
export function ogImage(path: string) {
  return `${SITE_URL}/og${path === "/" ? "/home" : path}.png`;
}

/** openGraph + twitter metadata for a page, with its generated share image. */
export function shareMeta(opts: {
  path: string;
  title: string;
  description?: string;
  alt: string;
  type?: "website" | "article";
  publishedTime?: string;
}) {
  const image = ogImage(opts.path);
  return {
    openGraph: {
      title: opts.title,
      description: opts.description,
      url: `${SITE_URL}${opts.path === "/" ? "" : opts.path}`,
      siteName: SITE_NAME,
      type: opts.type ?? "website",
      ...(opts.publishedTime ? { publishedTime: opts.publishedTime, authors: [SITE_NAME] } : {}),
      images: [{ url: image, width: 1200, height: 630, alt: opts.alt }],
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image" as const,
      title: opts.title,
      description: opts.description,
      creator: "@davistar21",
      images: [image],
    },
  };
}
