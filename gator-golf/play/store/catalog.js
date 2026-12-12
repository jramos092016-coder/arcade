/* Fixed-price, one-time products. Web sells only items with web: true.
   Prices shown in the shop come from this webPrice or from the store, nowhere else. */
window.SUNNY_CATALOG = [
  { id: "sunnyside.gator.cypresscove", type: "nonconsumable", title: "Cypress Cove Course", blurb: "9 new holes in a new swamp course." },
  { id: "sunnyside.gator.balls", type: "nonconsumable", title: "Ball & Trail Collection", blurb: "8 ball looks and 3 trails. Look only." },
  { id: "sunnyside.gator.supporter", type: "nonconsumable", title: "Supporter Pack", blurb: "Both packs plus a gold putter badge.", web: true, webPrice: "$2.99", includes: ["sunnyside.gator.cypresscove", "sunnyside.gator.balls"] }
];
