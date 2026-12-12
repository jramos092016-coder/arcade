/* Prices shown in the shop come from this catalog (webPrice) or from the store. */
window.SUNNY_CATALOG = [
  { id: "sunnyside.airboat.nightriver", type: "nonconsumable", title: "Night River", blurb: "A new lantern-lit river with 2 new obstacles." },
  { id: "sunnyside.airboat.boats", type: "nonconsumable", title: "Boat Collection", blurb: "6 boat looks and 3 wake trails. Look only." },
  {
    id: "sunnyside.airboat.supporter",
    type: "nonconsumable",
    title: "Supporter Pack",
    blurb: "Both packs plus a golden fan badge.",
    web: true,
    webPrice: "$2.99",
    includes: ["sunnyside.airboat.nightriver", "sunnyside.airboat.boats"]
  }
];
