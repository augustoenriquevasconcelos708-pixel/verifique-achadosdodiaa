import type { OrderBump } from "./products";

export const TREADMILL_PRODUCT_ID = "ref-20455";

/** Acessórios oferecidos só no checkout da esteira; o pagamento cobra estes preços. */
export const treadmillAccessoryBumps: OrderBump[] = [
  {
    id: "order-bump-tapete-protecao-esteira",
    productId: "tapete-protecao-esteira",
    title: "Tapete de proteção para esteira",
    description: "Ajuda a proteger o piso e reduzir a vibração durante a caminhada.",
    price: 79.9,
    originalPrice: 129.9,
    image: "/media/tapete-protecao-esteira/tapete-protecao-esteira.webp",
    onlyForProductId: TREADMILL_PRODUCT_ID,
  },
  {
    id: "order-bump-garrafa-termica-esportiva-750ml",
    productId: "garrafa-termica-esportiva-750ml",
    title: "Garrafa térmica esportiva 750 ml",
    description: "Mantenha sua bebida por perto e hidrate-se durante o treino.",
    price: 39.9,
    originalPrice: 69.9,
    image: "/media/garrafa-termica-esportiva-750ml/garrafa-termica-esportiva-750ml.webp",
    onlyForProductId: TREADMILL_PRODUCT_ID,
  },
  {
    id: "order-bump-kit-faixas-elasticas-resistencia",
    productId: "kit-faixas-elasticas-resistencia",
    title: "Kit com 3 faixas elásticas de resistência",
    description: "Três intensidades para complementar seus exercícios em casa.",
    price: 34.9,
    originalPrice: 59.9,
    image: "/media/kit-faixas-elasticas-resistencia/kit-faixas-elasticas-resistencia.webp",
    onlyForProductId: TREADMILL_PRODUCT_ID,
  },
  {
    id: "order-bump-toalha-esportiva-microfibra",
    productId: "toalha-esportiva-microfibra",
    title: "Toalha esportiva de microfibra",
    description: "Leve, macia e de secagem rápida para acompanhar o treino.",
    price: 24.9,
    originalPrice: 39.9,
    image: "/media/toalha-esportiva-microfibra/toalha-esportiva-microfibra.webp",
    onlyForProductId: TREADMILL_PRODUCT_ID,
  },
];
