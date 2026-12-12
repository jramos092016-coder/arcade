/** Fixed-price non-consumables. Web sells only the Supporter Pack. */

export const CATALOG = [
  {
    id: 'sunnyside.mangrove.archive',
    type: 'nonconsumable',
    title: 'Daily Archive',
    blurb: 'Play any past daily puzzle since launch.',
  },
  {
    id: 'sunnyside.mangrove.tides',
    type: 'nonconsumable',
    title: 'Tide Themes',
    blurb: '5 board looks. Look only.',
  },
  {
    id: 'sunnyside.mangrove.supporter',
    type: 'nonconsumable',
    title: 'Supporter Pack',
    blurb: 'Archive and Tide Themes plus a golden kayak badge.',
    web: true,
    webPrice: '$3.99',
    includes: ['sunnyside.mangrove.archive', 'sunnyside.mangrove.tides'],
  },
];

export function shopRows(list) {
  const rows = list.slice();
  const supporter = rows.find((row) => row.id === 'sunnyside.mangrove.supporter');
  if (!supporter || supporter.price == null) return rows;
  const price = money(supporter.price);
  const parts = rows.filter((row) => row.id !== supporter.id && row.price != null);
  const sum = parts.reduce((n, row) => n + (money(row.price) || 0), 0);
  if (price == null || parts.length < 2 || sum <= price) return rows;
  const save = (sum - price).toFixed(2);
  const first = { ...supporter, saves: save };
  return [first, ...rows.filter((row) => row.id !== supporter.id)];
}

function money(price) {
  const n = parseFloat(String(price).replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? n : null;
}
