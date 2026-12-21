import { createFileRoute, redirect } from "@tanstack/react-router";

/** The gate now lives at the site root; campaign links to /verificar keep working. */
export const Route = createFileRoute("/verificar")({
  head: () => ({ meta: [
    { title: "Abrir loja — Achadinhos do Dia" },
    { name: "description", content: "Acesso à loja Achadinhos do Dia com ofertas para sua casa." },
    { property: "og:title", content: "Abrir loja — Achadinhos do Dia" },
    { property: "og:description", content: "Acesse as ofertas da Achadinhos do Dia." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  beforeLoad: ({ location }) => {
    throw redirect({
      href: `/loja${location.searchStr}${location.hash ? `#${location.hash.replace(/^#/, "")}` : ""}`,
      reloadDocument: true,
    });
  },
  component: VerificarRedirect,
});

function VerificarRedirect() {
  return null;
}
