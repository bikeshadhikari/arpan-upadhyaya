// The Kathmandu Valley map: its projection and the family-business places on it.
// Shared by the map generator (scripts/gen-valley.mjs) and the page.

// Plate carrée around the valley, x stretched by cos(latitude) so distances are true.
const LON0 = 85.262, LON1 = 85.448, LAT0 = 27.645, LAT1 = 27.765;
const W = 1600;
const KX = W / (LON1 - LON0), KY = KX / Math.cos(27.705 * Math.PI / 180);
const H = Math.round((LAT1 - LAT0) * KY);
export const BOUNDS = { W, H };
export function project(lat, lon) { return [(lon - LON0) * KX, (LAT1 - lat) * KY]; }
project.inv = (x, y) => [LAT1 - y / KY, LON0 + x / KX];
export const PX_PER_KM = KX / (111.32 * Math.cos(27.705 * Math.PI / 180));

// Places where family enterprise in the valley is easy to see. Every fact here is
// taken from the sources listed below; nothing is invented.
export const KINDS = { trade: 'Trade', craft: 'Craft', industry: 'Industry' };
export const PLACES = [
  {
    id: 'asan', hx: 60, hy: -58, name: 'Asan', np: 'असन', kind: 'trade', lat: 27.7083, lon: 85.3127,
    trade: 'The old bazaar',
    text: 'Asan sits on one of the two old India–Tibet trade routes through Kathmandu and has been a market since ancient times. Tuladhar merchant families kept business houses as far away as Lhasa.',
    lens: 'Trading houses run by one family over many generations, across borders.',
    src: [0, 1]
  },
  {
    id: 'indrachowk', hx: -62, hy: -52, name: 'Indra Chowk', np: 'इन्द्रचोक', kind: 'trade', lat: 27.7062, lon: 85.3092,
    trade: 'Merchants and money-changers',
    text: 'Once the commercial centre of the city: goods from India and Tibet, and the sarafi money-changers. Some merchant families later moved from trade into industry.',
    lens: 'As families and incomes grew, brothers separated and one business became several.',
    src: [2]
  },
  {
    id: 'basantapur', hx: -74, hy: 22, name: 'Basantapur', np: 'बसन्तपुर', kind: 'trade', lat: 27.7042, lon: 85.3069,
    trade: 'Curio and art shops',
    text: 'Around Basantapur Durbar Square, many curio and art shops have traded from the same spot for five to six generations.',
    lens: 'The place itself is part of what is handed down.',
    src: [3]
  },
  {
    id: 'newroad', hx: 58, hy: 46, name: 'New Road', np: 'न्युरोड', kind: 'trade', lat: 27.7026, lon: 85.3123,
    trade: 'Gold and jewellery',
    text: 'Jewellery shops line most of New Road, a trade long led by Newar goldsmith families and now changing with new entrants.',
    lens: 'The traders’ association urges small family shops to adopt a corporate culture and merge into larger outlets.',
    src: [4]
  },
  {
    id: 'balaju', name: 'Balaju', np: 'बालाजु', kind: 'industry', lat: 27.7335, lon: 85.3005,
    trade: 'Nepal’s first industrial estate',
    text: 'Set up in 1960, the first industrial estate in Nepal. About 135 industries operate here today.',
    lens: 'Where the move from shop to factory began.',
    src: [5]
  },
  {
    id: 'ukubahal', name: 'Uku Bahal, Patan', np: 'उकु बहाल', kind: 'craft', lat: 27.6702, lon: 85.3236,
    trade: 'Lost-wax metal casting',
    text: 'Patan’s bronze images are cast at home, by Newar families, mostly Shakya; there are no large foundries. One sculptor’s family has worked in the craft for more than four generations.',
    lens: 'Sculptors report sons choosing other careers, while machine-made idols undercut prices.',
    src: [6, 7]
  },
  {
    id: 'jawalakhel', name: 'Jawalakhel', np: 'जावलाखेल', kind: 'craft', lat: 27.6727, lon: 85.3132,
    trade: 'Hand-knotted carpets',
    text: 'From 1960, Tibetan refugee families wove carpets at the Jawalakhel handicraft centre, the cradle of Nepal’s carpet industry. Private family carpet firms followed in the early 1970s.',
    lens: 'Skills carried by families became an export industry, which has since shrunk.',
    src: [8, 9]
  },
  {
    id: 'pottery', name: 'Pottery Square, Bhaktapur', np: 'कुमाले टोल', kind: 'craft', lat: 27.6703, lon: 85.4291,
    trade: 'Prajapati potters',
    text: 'About 150 Prajapati households live around Pottery Square, a craft passed from parent to child, but only a few dozen people still work at the wheel.',
    lens: 'The young leave because pottery alone cannot support a family: the successor gap in its plainest form.',
    src: [10, 11]
  }
];

export const SOURCES = [
  ['Asan, Kathmandu (Wikipedia)', 'https://en.wikipedia.org/wiki/Asan,_Kathmandu'],
  ['Tuladhar (Wikipedia)', 'https://en.wikipedia.org/wiki/Tuladhar'],
  ['The city centre of that time: Indrachowk (Kantipur)', 'https://ekantipur.com/koseli/2025/07/05/en/the-city-centre-of-that-time-indrachowk-06-54.html'],
  ['Basantapur Durbar Square curio shops (Ratopati)', 'https://english.ratopati.com/story/47264'],
  ['All that glitter (Nepali Times)', 'https://nepalitimes.com/all-that-glitter'],
  ['3 industrial estates, 255 industries (Republica)', 'https://myrepublica.nagariknetwork.com/news/3-industrial-estates-255-industries'],
  ['Patan Museum: metal casting (Wisdom Library)', 'https://www.wisdomlib.org/gallery/patan-museum-nepal/6990'],
  ['Metal sculpting has a new enemy: technology (Kathmandu Post)', 'https://kathmandupost.com/arts/2020/01/22/metal-sculpting-has-a-new-enemy-technology'],
  ['Jawalakhel (Wikipedia)', 'https://en.wikipedia.org/wiki/Jawalakhel'],
  ['Nepali Tibetan carpets, more than mere rugs (Republica)', 'https://myrepublica.nagariknetwork.com/news/nepali-tibetan-carpets-more-than-mere-rugs'],
  ['Bhaktapur’s pottery makers struggling to keep trade alive (Kathmandu Post)', 'https://kathmandupost.com/valley/2016/10/31/bhaktapurs-pottery-makers-struggling-to-keep-trade-alive'],
  ['Bhaktapur pottery and clay art traditions (Onlinekhabar)', 'https://english.onlinekhabar.com/bhaktapur-pottery-clay-art-traditions.html']
];
