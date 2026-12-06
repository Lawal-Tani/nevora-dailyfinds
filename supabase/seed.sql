-- Optional: Seed initial NEVORA curated products into Supabase
-- Run this in Supabase SQL Editor AFTER running supabase/schema.sql

insert into public.products (
  id, name, subtitle, category, price, compare_at_price, is_daily_deal, deal_label,
  in_stock, image_url, variants, description, details, dimensions, dispatch_note, tag, sort_order
) values
(
  'solis-woodwick-candle',
  'Solis Wood-Wick Soy Candle',
  'Cedarwood, White Fig & Warm Amber',
  'Home Essentials',
  24500, 31000, true, 'NEVORA DAILY DEAL', true,
  '/images/prod-candle.jpg',
  '["280g Vessel", "520g Double Wick"]'::jsonb,
  'Hand-poured botanical soy wax finished with a softly crackling wooden wick and brushed gold screw-top lid. Formulated to scent open living spaces calmly without overpowering the room.',
  '["100% natural soy & coconut wax blend", "Sustainably sourced crackling cedar wood wick (55-hour burn)", "Reusable heavy glass apothecary jar with brushed gold lid"]'::jsonb,
  '8.8 cm × 11 cm · 280g net weight',
  'Same-day Lagos Island delivery · Complimentary gift sleeve',
  'Bestseller', 1
),
(
  'aurelia-crystal-flutes',
  'Aurelia Crystal Celebration Flutes',
  'Set of Four · Hand-Blown Stemware',
  'Party Supplies',
  56000, 68000, true, 'NEVORA DAILY DEAL', true,
  '/images/prod-coupes.jpg',
  '["Set of 4", "Host Set of 6"]'::jsonb,
  'Feather-light blown crystal stemware shaped to hold fine effervescence from the first toast to the last course. Clean silhouettes that pair effortlessly with both casual brunches and formal dinners.',
  '["Lead-free hand-blown crystal glass", "230 ml capacity with fine laser-cut rim", "Presented in a partitioned linen-textured storage box"]'::jsonb,
  '6.8 cm Ø × 23.5 cm H · 230 ml',
  'Ready for same-day event dispatch in Lagos',
  'Signature Edit', 2
),
(
  'vesper-sanctuary-set',
  'Vesper Sanctuary Spa Gift Set',
  'Votive Candle, Mineral Bath Salts & Stone Tray',
  'Curated Gifts',
  44500, 54000, true, 'NEVORA DAILY DEAL', true,
  '/images/prod-diffuser.jpg',
  '["White Tea & Orchid", "Eucalyptus & Sea Salt"]'::jsonb,
  'An unhurried evening ritual curated in one calming edit: a hand-poured glass votive candle, mineral-rich botanical soaking salts in a wooden scoop dish, and honed river stones.',
  '["Includes unscented or delicately scented botanical votive", "Coarse sea-mineral bath salts with natural essential oils", "Arrives ribbon-wrapped with a handwritten card"]'::jsonb,
  'Presented in 26 cm × 20 cm cream keepsake carton',
  'Includes complimentary handwritten gift card',
  'Thoughtful Gift', 3
),
(
  'kora-stoneware-vase',
  'Kora Sculptural Pebble Vase',
  'Hand-Textured Speckled Stoneware',
  'Home Essentials',
  44000, null, false, null, true,
  '/images/prod-vase.jpg',
  '["Speckled Sand (24cm)", "Warm Alabaster (30cm)"]'::jsonb,
  'An architectural open-centre ceramic vessel finished in a softly dimpled speckled stone glaze. Holds a single sculptural stem or stands quietly on its own in natural daylight.',
  '["Kiln-fired high-density speckled stoneware", "Hand-pressed organic dimpled surface texture", "Watertight glazed interior for fresh or dried botanicals"]'::jsonb,
  '22 cm W × 24 cm H',
  'Protective double-boxed Lagos & nationwide dispatch',
  null, 4
),
(
  'kuro-stoneware-teapot',
  'Kuro Matte Stoneware Teapot',
  'Charcoal Glaze with Warm Terracotta Rim',
  'Home Essentials',
  31500, 38500, true, 'LIMITED OFFER', true,
  '/images/prod-carafe.jpg',
  '["900ml Teapot"]'::jsonb,
  'Wheel-thrown stoneware finished in velvety matte obsidian charcoal with a restrained warm terracotta collar. Retains heat gracefully for slow morning infusions and afternoon hosting.',
  '["Thick-walled stoneware for natural heat retention", "Built-in ceramic strainer for loose-leaf teas", "Ergonomic balanced handle & drip-free pour spout"]'::jsonb,
  '900 ml · 14.5 cm H',
  'In stock · Dispatches within 24 hours in Lagos',
  null, 5
),
(
  'maris-tiered-server',
  'Maris Tiered Hosting Stand',
  'Turned Timber & Matte Iron Three-Tier',
  'Party Supplies',
  74000, null, false, null, true,
  '/images/prod-tray.jpg',
  '["Three-Tier Arch", "Two-Tier Counter Stand"]'::jsonb,
  'A gallery-inspired serving stand pairing slender hand-welded iron framing with warm oiled timber platters. Built for pastry spreads, grazing tables, and effortless weekend entertaining.',
  '["Powder-coated matte charcoal iron arch frame", "Removable solid acacia & ceramic serving tiers", "Wipes clean effortlessly after gatherings"]'::jsonb,
  '32 cm W × 48 cm H',
  'Available for private dinner & event styling orders',
  null, 6
),
(
  'celeste-crackle-tureen',
  'Céleste Crackle-Glaze Tureen',
  'Heirloom Ivory Ceramic Serving Dish',
  'Party Supplies',
  62000, null, false, null, true,
  '/images/prod-napkins.jpg',
  '["Ivory Crackle (2.4L)"]'::jsonb,
  'A timeless footed porcelain serving tureen distinguished by its delicate antique crackle glaze, sculptural handles, and fitted lid that keeps shared courses warm at the center of the table.',
  '["Fine glazed stoneware with subtle artisan crackle finish", "Fitted dome lid with ladle notch and sculpted finial", "Footed pedestal base for balanced table presence"]'::jsonb,
  '30 cm W × 19 cm H · 2.4 L capacity',
  'Protective double-boxed courier delivery across Nigeria',
  null, 7
),
(
  'nevora-housewarming-edit',
  'The Artisan Tableware Gift Edit',
  'Curated 6-Piece Matte Stoneware Hamper',
  'Curated Gifts',
  82000, 96000, true, 'NEVORA DAILY DEAL', true,
  '/images/prod-hamper.jpg',
  '["Warm Chalk & Sand", "All-Ivory Minimal"]'::jsonb,
  'Our signature housewarming and wedding gift — six tactile stoneware bowls, tumblers, and pouring vessels in unglazed chalk and warm clay tones, dressed in our rigid cream linen keepsake box.',
  '["6 hand-finished matte stoneware vessels & nesting bowls", "Presented in Nevora linen-bound box with champagne ribbon", "Includes cotton-paper card with hand-lettered message"]'::jsonb,
  '36 cm × 28 cm × 14 cm presented keepsake box',
  'Complimentary same-day courier across VI, Ikoyi & Lekki',
  'Client Favourite', 8
)
on conflict (id) do nothing;
