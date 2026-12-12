/* Crest Fusion catalog. One-time cosmetics and the Supporter Pack only.
   Web sale is the Supporter Pack (web:true). Outfit and pet rows are iOS-only until a store lists them. */
(function(root){
var CATALOG = [
  { id: 'sunnyside.crest.outfit_ninja', type: 'nonconsumable', title: 'Moon Ninja Outfit', blurb: 'A look for your hero. Cosmetic only.' },
  { id: 'sunnyside.crest.outfit_pirate', type: 'nonconsumable', title: 'Sky Pirate Outfit', blurb: 'A look for your hero. Cosmetic only.' },
  { id: 'sunnyside.crest.petskin_raincoat', type: 'nonconsumable', title: 'Raincoat Pet Skin', blurb: 'A look for your pet. Cosmetic only.' },
  { id: 'sunnyside.crest.supporter', type: 'nonconsumable', title: 'Supporter Pack', blurb: 'Moon Ninja and Sky Pirate outfits, Raincoat pet skin, and a supporter badge.', web: true, webPrice: '$7.99', includes: ['sunnyside.crest.outfit_ninja', 'sunnyside.crest.outfit_pirate', 'sunnyside.crest.petskin_raincoat'] }
];
root.SUNNY_CATALOG = CATALOG;
if(typeof module!=='undefined'&&module.exports)module.exports=CATALOG;
})(typeof globalThis!=='undefined'?globalThis:this);
