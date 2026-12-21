import { PUBLISHED_SITE } from "./payment-providers";

/** Domínios próprios da loja: neles as mídias nunca mudam de origem. */
export const STORE_OWN_HOSTS = ["creamys.online"];

export function isStoreHost(hostname: string, extras: readonly string[] = STORE_OWN_HOSTS) {
  const host = hostname.toLowerCase();
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.endsWith(".lovable.app") ||
    host.endsWith(".lovableproject.com") ||
    extras.some((own) => host === own || host.endsWith(`.${own}`))
  );
}

/**
 * Endereço oficial de uma mídia que falhou num domínio espelhado.
 * Só troca a origem de mídias servidas pelo próprio espelho; devolve null
 * quando não há o que recuperar (domínio oficial, mídia externa, data:, blob:).
 */
export function officialMediaUrl(src: string, pageUrl: string, official: string = PUBLISHED_SITE): string | null {
  try {
    const page = new URL(pageUrl);
    if (isStoreHost(page.hostname)) return null;
    const media = new URL(src, page);
    if (media.origin !== page.origin) return null;
    return `${official.replace(/\/+$/, "")}${media.pathname}${media.search}`;
  } catch {
    return null;
  }
}

/**
 * Script do <head>: roda antes de a página iniciar, então recupera fotos e
 * vídeos mesmo quando o espelho bloqueia os arquivos da própria página.
 * Uma tentativa por mídia em cada elemento (a falha na loja oficial não é
 * repetida), sem loops; nunca muda o endereço do visitante.
 */
export const mirrorMediaScript = `(function(){try{
var OFF=${JSON.stringify(PUBLISHED_SITE.replace(/\/+$/, ""))},OWN=${JSON.stringify(STORE_OWN_HOSTS)};
var h=location.hostname.toLowerCase();
if(h==="localhost"||h==="127.0.0.1"||/\\.lovable\\.app$/.test(h)||/\\.lovableproject\\.com$/.test(h)||OWN.some(function(d){return h===d||h.slice(-d.length-1)==="."+d}))return;
function fix(el){try{
if(!el||!el.getAttribute)return;
var tag=el.tagName;if(tag!=="IMG"&&tag!=="VIDEO"&&tag!=="SOURCE"&&tag!=="AUDIO")return;
var raw=el.getAttribute("src");if(!raw)return;
var u=new URL(raw,location.href);if(u.origin!==location.origin)return;
var key=u.pathname+u.search;if(el.getAttribute("data-mirror-retry")===key)return;
el.setAttribute("data-mirror-retry",key);
if(tag==="IMG"){el.removeAttribute("srcset")}
el.src=OFF+u.pathname+u.search;
if(tag==="VIDEO"&&el.poster){try{var p=new URL(el.poster,location.href);if(p.origin===location.origin)el.poster=OFF+p.pathname+p.search}catch(e){}}
if(tag==="SOURCE"&&el.parentNode&&el.parentNode.load)el.parentNode.load();
}catch(e){}}
document.addEventListener("error",function(ev){fix(ev.target)},true);
function sweep(){var imgs=document.images;for(var i=0;i<imgs.length;i++){var im=imgs[i];if(im.complete&&im.naturalWidth===0&&im.getAttribute("src"))fix(im)}}
document.addEventListener("DOMContentLoaded",sweep);window.addEventListener("load",sweep);
}catch(e){}})();`;
