export const seo = (title: string, description: string) => ({
  meta: [
    { title: `${title} · Agency OS` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · Agency OS` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ],
});

export const publicSeo = (title: string, description: string) => ({
  meta: [
    { title: `${title} · OR-E` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · OR-E` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ],
});
