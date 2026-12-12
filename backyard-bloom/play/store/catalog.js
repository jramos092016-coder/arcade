/* Catalog for SunnyStore. Prices shown to players come from here on the web, or from the store on iOS. */
window.SUNNY_CATALOG = [
  {
    id: "sunnyside.bloom.orchids",
    type: "nonconsumable",
    title: "Orchid Collection",
    blurb: "6 new orchids with the same growth and pay as free plants.",
  },
  {
    id: "sunnyside.bloom.lanai",
    type: "nonconsumable",
    title: "Lanai Decor",
    blurb: "5 yard decorations and a sunset look. Look only.",
  },
  {
    id: "sunnyside.bloom.supporter",
    type: "nonconsumable",
    title: "Supporter Pack",
    blurb: "Both packs plus a golden watering can.",
    web: true,
    webPrice: "$2.99",
    includes: ["sunnyside.bloom.orchids", "sunnyside.bloom.lanai"],
  },
];
