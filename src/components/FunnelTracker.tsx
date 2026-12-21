import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { canTrack, onConsentChange, readChoice } from "@/lib/consent";
import { readTrackingRecoveryOrders } from "@/lib/last-order";
import { withdrawVantraPermission } from "@/lib/vantra-privacy.functions";

const FUNNEL_PATHS = new Set(["/", "/verificacao01", "/verificacao02", "/verificacao03", "/loja", "/verificar", "/produto", "/carrinho", "/checkout", "/checkout01", "/checkout02", "/upsell", "/upsell2", "/downsell", "/obrigado"]);
export function FunnelTracker() {
  const pathname = useRouterState({ select: state => state.location.pathname });
  const enabled = FUNNEL_PATHS.has(pathname);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let loaded = Boolean(document.getElementById("vantra-funnel-tracker"));
    const refresh = async () => {
      const permitted = await canTrack("advertising");
      if (!active) return;
      if (!permitted) {
        if (readChoice("advertising") === "denied") {
          const orders = readTrackingRecoveryOrders().flatMap(order => order.trackingToken ? [{ id: order.id, trackingToken: order.trackingToken }] : []);
          if (orders.length) await withdrawVantraPermission({ data: orders.slice(-40) });
        }
        // A reload removes third-party listeners too, not just their script element.
        if (loaded) window.location.reload();
        return;
      }
      if (document.getElementById("vantra-funnel-tracker")) return;
      const script = document.createElement("script");
      script.id = "vantra-funnel-tracker";
      script.async = true;
      script.src = "https://vantratrack.com/tracker.js";
      script.dataset["project"] = "vp_c807ab5d80dc4996839753c96f3966dc609320b2";
      document.head.appendChild(script);
      loaded = true;
    };
    const sync = () => { refresh().catch(() => {}); };
    sync();
    const unsubscribe = onConsentChange(sync);
    return () => { active = false; unsubscribe(); };
  }, [enabled]);
  return null;
}