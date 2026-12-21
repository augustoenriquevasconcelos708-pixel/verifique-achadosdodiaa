import type { Variation } from "./products";

/** Mídias salvas como arquivos reais em public/media/tv-tcl-43s5k/. */
const media = (file: string) => `/media/tv-tcl-43s5k/${file}`;

/** Preço promocional definido pelo lojista; o riscado e o desconto saem daqui. */
export const TV_TCL_43_PRICE = 89.9;
export const TV_TCL_43_ORIGINAL_PRICE = 2599;

const images = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => media(`tv-${n}.webp`));

/** TCL 43S5K — tudo daqui vem do anúncio da Magazine Luiza (240424200).
 * O anúncio não lista avaliações escritas nem total de vendidos, então ficam vazios.
 */
export const tvTcl43Variation: Variation = {
  name: "43 polegadas",
  image: media("tv-1.webp"),
  images,
  price: TV_TCL_43_PRICE,
  originalPrice: TV_TCL_43_ORIGINAL_PRICE,
  details: {
    title: "Smart TV 43\" TCL Full HD QLED 43S5K Google TV 2 HDMI",
    shortName: "Smart TV TCL 43\" S5K",
    sourceUrl: "https://www.magazineluiza.com.br/smart-tv-43-tcl-full-hd-qled-43s5k-google-tv-2-hdmi/p/240424200/et/tves/",
    bonusText: "QLED Full HD 60Hz",
    rating: 0,
    ratingCount: 0,
    soldCount: 0,
    reviewsTotal: 0,
    reviewsAverage: 0,
    reviewsWithMedia: "",
    reviewsOrigin: undefined,
    reviews: [],
    description: [
      "A Smart TV TCL 43S5K de 43\" transforma sua rotina de entretenimento em uma experiência imersiva. Equipada com tela QLED e resolução Full HD, entrega nitidez e cores vibrantes para filmes, séries, transmissões esportivas ou partidas de videogame no dia a dia.",
      "## Tecnologia QLED e fluidez de 60Hz para cenas realistas",
      "O painel QLED combinado à resolução Full HD reproduz tonalidades intensas e um nível de detalhe que aproxima cada imagem da realidade, valorizando tanto cenas escuras quanto ambientes mais iluminados. A taxa de atualização de 60Hz mantém os movimentos contínuos e nítidos durante transmissões ao vivo, filmes de ação ou jogos eletrônicos.",
      "## Sistema operacional Google TV com organização centralizada",
      "O sistema operacional Google TV reúne filmes, séries e aplicativos em uma única interface intuitiva. A navegação responsiva facilita o acesso rápido às principais plataformas de streaming, tornando o controle diário acessível para toda a família.",
      "## Conectividade versátil com duas entradas HDMI",
      "O modelo conta com 2 entradas HDMI que permitem conectar consoles de videogame, notebooks ou reprodutores de mídia simultaneamente, sem precisar desconectar cabos a cada troca de aparelho.",
    ],
    specs: [
      { label: "Marca", value: "TCL" },
      { label: "Modelo", value: "43S5K" },
      { label: "Tamanho da tela", value: "43 polegadas" },
      { label: "Tipo de display", value: "QLED" },
      { label: "Painel da tela", value: "VA" },
      { label: "Resolução", value: "Full HD" },
      { label: "Taxa de atualização", value: "60Hz" },
      { label: "Formato da tela", value: "16:9" },
      { label: "Sistema operacional", value: "Google TV" },
      { label: "Conectividade", value: "Wi-Fi Dual Band 2.4 GHz e 5 GHz, Bluetooth 5.0" },
      { label: "Conexões", value: "1 porta LAN, 2 HDMI, 1 USB, 1 entrada AV, 1 entrada para antena/cabo, 1 saída de áudio digital (óptica), 1 entrada P3 (fone de ouvido)" },
      { label: "Controle remoto", value: "RC713A" },
      { label: "Conversor digital", value: "Sim" },
      { label: "Aplicativos pré-instalados", value: "YouTube, Netflix, GloboPlay, YouTube Music, Disney+, Directv GO, Prime Video, Apple TV, Spotify, HBO Max, Twitch, Deezer, Star+" },
      { label: "Distância recomendada de visualização", value: "1,4 m" },
      { label: "Voltagem", value: "Bivolt" },
      { label: "Consumo aproximado de energia", value: "Máx. 80 W" },
      { label: "Padrão de furação", value: "100 x 100" },
      { label: "Dimensões (L x A x P)", value: "954 x 554 x 77 mm" },
      { label: "Peso do produto", value: "5,2 kg" },
      { label: "Cor da base e da borda", value: "Preto" },
      { label: "Ano de lançamento", value: "2025" },
      { label: "Conteúdo da embalagem", value: "1 Smart TV" },
    ],
    differentials: [
      "Tela QLED com resolução Full HD",
      "Taxa de atualização de 60Hz",
      "Google TV com os principais aplicativos de streaming",
      "Wi-Fi Dual Band e Bluetooth 5.0",
      "2 entradas HDMI e 1 USB",
      "HDR10 e ângulo de visão acima de 178°",
      "Conversor digital integrado",
    ],
  },
};
