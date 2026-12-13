export type Category = string;

export const DEFAULT_CATEGORIES = [
  'Home Essentials',
  'Party Supplies',
  'Curated Gifts',
  'Apparel & Loungewear',
  'Fragrance',
  'Tableware',
  'Accessories',
];

export interface ProductVariant {
  id: string;
  title: string;
  price: number;
  compareAtPrice?: number;
  availableForSale: boolean;
}

export interface Product {
  id: string;
  handle?: string;
  name: string;
  subtitle: string;
  category: string;
  price: number;
  compareAtPrice?: number;
  isDailyDeal?: boolean;
  dealLabel?: string;
  inStock?: boolean;
  image: string;
  variants: string[];
  variantDetails?: ProductVariant[];
  description: string;
  details: string[];
  dimensions: string;
  dispatchNote: string;
  tag?: string;
  rating?: number;
  reviewCount?: number;
  soldCount?: number;
  stockCount?: number;
}

export const formatNaira = (amount: number): string => {
  return `₦${Math.round(amount).toLocaleString('en-NG')}`;
};

export const getSavings = (product: Product): number => {
  if (!product.compareAtPrice || product.compareAtPrice <= product.price) return 0;
  return product.compareAtPrice - product.price;
};

export const getSavingsPercent = (product: Product): number => {
  if (!product.compareAtPrice || product.compareAtPrice <= product.price) return 0;
  return Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100);
};

export const PRODUCTS: Product[] = [
  {
    id: 'solis-woodwick-candle',
    name: 'Solis Wood-Wick Soy Candle',
    subtitle: 'Cedarwood, White Fig & Warm Amber',
    category: 'Home Essentials',
    price: 24500,
    compareAtPrice: 31000,
    isDailyDeal: true,
    dealLabel: 'NEVORA DAILY DEAL',
    inStock: true,
    image: '/images/prod-candle.jpg',
    variants: ['280g Vessel', '520g Double Wick'],
    description:
      'Hand-poured botanical soy wax finished with a softly crackling wooden wick and brushed gold screw-top lid. Formulated to scent open living spaces calmly without overpowering the room.',
    details: [
      '100% natural soy & coconut wax blend',
      'Sustainably sourced crackling cedar wood wick (55-hour burn)',
      'Reusable heavy glass apothecary jar with brushed gold lid',
    ],
    dimensions: '8.8 cm × 11 cm · 280g net weight',
    dispatchNote: 'Same-day Lagos Island delivery · Complimentary gift sleeve',
    tag: 'Bestseller',
    rating: 4.9,
    reviewCount: 48,
    soldCount: 164,
    stockCount: 7,
  },
  {
    id: 'aurelia-crystal-flutes',
    name: 'Aurelia Crystal Celebration Flutes',
    subtitle: 'Set of Four · Hand-Blown Stemware',
    category: 'Party Supplies',
    price: 56000,
    compareAtPrice: 68000,
    isDailyDeal: true,
    dealLabel: 'NEVORA DAILY DEAL',
    inStock: true,
    image: '/images/prod-coupes.jpg',
    variants: ['Set of 4', 'Host Set of 6'],
    description:
      'Feather-light blown crystal stemware shaped to hold fine effervescence from the first toast to the last course. Clean silhouettes that pair effortlessly with both casual brunches and formal dinners.',
    details: [
      'Lead-free hand-blown crystal glass',
      '230 ml capacity with fine laser-cut rim',
      'Presented in a partitioned linen-textured storage box',
    ],
    dimensions: '6.8 cm Ø × 23.5 cm H · 230 ml',
    dispatchNote: 'Ready for same-day event dispatch in Lagos',
    tag: 'Signature Edit',
    rating: 5.0,
    reviewCount: 31,
    soldCount: 89,
    stockCount: 5,
  },
  {
    id: 'vesper-sanctuary-set',
    name: 'Vesper Sanctuary Spa Gift Set',
    subtitle: 'Votive Candle, Mineral Bath Salts & Stone Tray',
    category: 'Curated Gifts',
    price: 44500,
    compareAtPrice: 54000,
    isDailyDeal: true,
    dealLabel: 'NEVORA DAILY DEAL',
    inStock: true,
    image: '/images/prod-diffuser.jpg',
    variants: ['White Tea & Orchid', 'Eucalyptus & Sea Salt'],
    description:
      'An unhurried evening ritual curated in one calming edit: a hand-poured glass votive candle, mineral-rich botanical soaking salts in a wooden scoop dish, and honed river stones.',
    details: [
      'Includes unscented or delicately scented botanical votive',
      'Coarse sea-mineral bath salts with natural essential oils',
      'Arrives ribbon-wrapped with a handwritten card',
    ],
    dimensions: 'Presented in 26 cm × 20 cm cream keepsake carton',
    dispatchNote: 'Includes complimentary handwritten gift card',
    tag: 'Thoughtful Gift',
    rating: 4.9,
    reviewCount: 27,
    soldCount: 74,
    stockCount: 9,
  },
  {
    id: 'kora-stoneware-vase',
    name: 'Kora Sculptural Pebble Vase',
    subtitle: 'Hand-Textured Speckled Stoneware',
    category: 'Home Essentials',
    price: 44000,
    inStock: true,
    image: '/images/prod-vase.jpg',
    variants: ['Speckled Sand (24cm)', 'Warm Alabaster (30cm)'],
    description:
      'An architectural open-centre ceramic vessel finished in a softly dimpled speckled stone glaze. Holds a single sculptural stem or stands quietly on its own in natural daylight.',
    details: [
      'Kiln-fired high-density speckled stoneware',
      'Hand-pressed organic dimpled surface texture',
      'Watertight glazed interior for fresh or dried botanicals',
    ],
    dimensions: '22 cm W × 24 cm H',
    dispatchNote: 'Protective double-boxed Lagos & nationwide dispatch',
    rating: 4.8,
    reviewCount: 19,
    soldCount: 52,
  },
  {
    id: 'kuro-stoneware-teapot',
    name: 'Kuro Matte Stoneware Teapot',
    subtitle: 'Charcoal Glaze with Warm Terracotta Rim',
    category: 'Home Essentials',
    price: 31500,
    compareAtPrice: 38500,
    isDailyDeal: true,
    dealLabel: 'LIMITED OFFER',
    inStock: true,
    image: '/images/prod-carafe.jpg',
    variants: ['900ml Teapot'],
    description:
      'Wheel-thrown stoneware finished in velvety matte obsidian charcoal with a restrained warm terracotta collar. Retains heat gracefully for slow morning infusions and afternoon hosting.',
    details: [
      'Thick-walled stoneware for natural heat retention',
      'Built-in ceramic strainer for loose-leaf teas',
      'Ergonomic balanced handle & drip-free pour spout',
    ],
    dimensions: '900 ml · 14.5 cm H',
    dispatchNote: 'In stock · Dispatches within 24 hours in Lagos',
    rating: 5.0,
    reviewCount: 22,
    soldCount: 68,
    stockCount: 6,
  },
  {
    id: 'maris-tiered-server',
    name: 'Maris Tiered Hosting Stand',
    subtitle: 'Turned Timber & Matte Iron Three-Tier',
    category: 'Party Supplies',
    price: 74000,
    inStock: true,
    image: '/images/prod-tray.jpg',
    variants: ['Three-Tier Arch', 'Two-Tier Counter Stand'],
    description:
      'A gallery-inspired serving stand pairing slender hand-welded iron framing with warm oiled timber platters. Built for pastry spreads, grazing tables, and effortless weekend entertaining.',
    details: [
      'Powder-coated matte charcoal iron arch frame',
      'Removable solid acacia & ceramic serving tiers',
      'Wipes clean effortlessly after gatherings',
    ],
    dimensions: '32 cm W × 48 cm H',
    dispatchNote: 'Available for private dinner & event styling orders',
    rating: 4.8,
    reviewCount: 14,
    soldCount: 36,
    stockCount: 4,
  },
  {
    id: 'celeste-crackle-tureen',
    name: 'Céleste Crackle-Glaze Tureen',
    subtitle: 'Heirloom Ivory Ceramic Serving Dish',
    category: 'Party Supplies',
    price: 62000,
    inStock: true,
    image: '/images/prod-napkins.jpg',
    variants: ['Ivory Crackle (2.4L)'],
    description:
      'A timeless footed porcelain serving tureen distinguished by its delicate antique crackle glaze, sculptural handles, and fitted lid that keeps shared courses warm at the center of the table.',
    details: [
      'Fine glazed stoneware with subtle artisan crackle finish',
      'Fitted dome lid with ladle notch and sculpted finial',
      'Footed pedestal base for balanced table presence',
    ],
    dimensions: '30 cm W × 19 cm H · 2.4 L capacity',
    dispatchNote: 'Protective double-boxed courier delivery across Nigeria',
    rating: 4.9,
    reviewCount: 16,
    soldCount: 41,
  },
  {
    id: 'nevora-housewarming-edit',
    name: 'The Artisan Tableware Gift Edit',
    subtitle: 'Curated 6-Piece Matte Stoneware Hamper',
    category: 'Curated Gifts',
    price: 82000,
    compareAtPrice: 96000,
    isDailyDeal: true,
    dealLabel: 'NEVORA DAILY DEAL',
    inStock: true,
    image: '/images/prod-hamper.jpg',
    variants: ['Warm Chalk & Sand', 'All-Ivory Minimal'],
    description:
      'Our signature housewarming and wedding gift — six tactile stoneware bowls, tumblers, and pouring vessels in unglazed chalk and warm clay tones, dressed in our rigid cream linen keepsake box.',
    details: [
      '6 hand-finished matte stoneware vessels & nesting bowls',
      'Presented in Nevora linen-bound box with champagne ribbon',
      'Includes cotton-paper card with hand-lettered message',
    ],
    dimensions: '36 cm × 28 cm × 14 cm presented keepsake box',
    dispatchNote: 'Complimentary same-day courier across VI, Ikoyi & Lekki',
    tag: 'Client Favourite',
    rating: 5.0,
    reviewCount: 39,
    soldCount: 112,
    stockCount: 8,
  },
];

export const CURATED_WORLDS = [
  {
    id: 'Home Essentials' as const,
    number: '01',
    title: 'Home Essentials',
    subtitle: 'Tactile stoneware, ribbed vessels, and quiet scent rituals for serene everyday spaces.',
    image: '/images/cat-home.jpg',
  },
  {
    id: 'Party Supplies' as const,
    number: '02',
    title: 'Party & Hosting',
    subtitle: 'Hand-blown stemware, heirloom serving pieces, and candlelight for gatherings worth remembering.',
    image: '/images/cat-party.jpg',
  },
  {
    id: 'Curated Gifts' as const,
    number: '03',
    title: 'Thoughtful Gifts',
    subtitle: 'Ready-to-present keepsake hampers wrapped in cotton paper, satin ribbon, and handwritten notes.',
    image: '/images/cat-gifts.jpg',
  },
];

export interface DeliveryZone {
  id: string;
  label: string;
  eta: string;
  fee: number;
}

export const DELIVERY_ZONES: DeliveryZone[] = [
  {
    id: 'island',
    label: 'Lagos Island (VI, Ikoyi, Lekki Ph. 1)',
    eta: 'Same-day / Next-day courier',
    fee: 4500,
  },
  {
    id: 'lekki-ext',
    label: 'Lekki Axis (Chevron, VGC, Ajah)',
    eta: 'Next-day courier',
    fee: 5500,
  },
  {
    id: 'mainland',
    label: 'Lagos Mainland (Ikeja, GRA, Surulere, Yaba)',
    eta: '1–2 business days',
    fee: 6000,
  },
  {
    id: 'nationwide',
    label: 'Abuja, Port Harcourt & Nationwide',
    eta: '2–4 business days (insured air/road)',
    fee: 9500,
  },
  {
    id: 'pickup',
    label: 'Lagos Studio Collection',
    eta: 'Ready in 3 hours (by appointment)',
    fee: 0,
  },
];

export const FREE_DELIVERY_THRESHOLD = 100000;
