-- Abhinav Momos Palace - Exact Initial Menu Seed Data
-- Run AFTER supabase/schema.sql in Supabase Dashboard -> SQL Editor

insert into public.restaurant_settings (
  id, restaurant_name, tagline, greeting, phone, whatsapp_number,
  address, google_maps_url, instagram_url, facebook_url, opening_hours
) values (
  1, 'ABHINAV MOMOS PALACE', 'FEEL YOUR FOOD', 'राम राम जी',
  '9311966576', '919311966576', '', '', '', '', ''
) on conflict (id) do nothing;

insert into public.categories (name, slug, filter_group, description, sort_order) values
  ('Best Sellers', 'best-sellers', 'best-sellers', 'Our most-loved Afghani, Gravy and Kurkure Afghani signatures.', 1),
  ('Kuch Crunchy Ho Jaye', 'kuch-crunchy-ho-jaye', 'momos', 'Golden crumb-coated crispy Kurkure momos served piping hot.', 2),
  ('Cheesy Momos', 'cheesy-momos', 'momos', 'Molten cheese and sweet corn packed inside a crisp golden shell.', 3),
  ('Steam Momos', 'steam-momos', 'momos', 'Classic steamed and crispy fried veg, paneer and soya momos.', 4),
  ('Samosa', 'samosa', 'snacks', 'Flaky golden triangular samosas paired with chutney.', 5),
  ('Spring Roll & Sides', 'spring-roll-sides', 'snacks', 'Crunchy vegetable spring rolls and seasoned loaded fries.', 6),
  ('Tandoor Ka Tadka', 'tandoor-ka-tadka', 'momos', 'Smoky clay-oven charred tandoori & afghani favourites.', 7),
  ('Momos Combos', 'momos-combos', 'combos', 'Taste all five signature momo styles on one grand platter.', 8)
on conflict (slug) do nothing;

-- Seed menu items using category slugs
with cat as (select id, slug from public.categories)
insert into public.menu_items (
  category_id, name, description, price, half_price, full_price,
  serving_note, combo_includes, image_url, is_best_seller, is_available,
  is_combo, tag_label, sort_order
)
select c.id, v.name, v.description, v.price, v.half_price, v.full_price,
       v.serving_note, v.combo_includes, v.image_url, v.is_best_seller, true,
       v.is_combo, v.tag_label, v.sort_order
from (values
  -- BEST SELLERS
  ('best-sellers', 'Paneer Afghani Momos', 'Soft paneer dumplings tossed in rich creamy Afghani malai sauce and light herbs.', 200, null, null, '8 pcs', null, '/images/afghani-momos.jpg', true, false, 'Afghani Momos', 1),
  ('best-sellers', 'Veg. Afghani Momos', 'Fresh vegetable momos coated in velvety cashew-cream Afghani marinade.', 180, null, null, '8 pcs', null, '/images/afghani-momos.jpg', true, false, 'Afghani Momos', 2),
  ('best-sellers', 'Veg. Gravy Momos', 'Juicy veg momos simmered in glossy spicy red chili-garlic gravy.', 180, null, null, '8 pcs', null, '/images/gravy-momos.jpg', true, false, 'Gravy Momos', 3),
  ('best-sellers', 'Paneer Gravy Momos', 'Paneer-filled momos coated in tangy, aromatic Indo-Chinese tomato gravy.', 160, null, null, '8 pcs', null, '/images/gravy-momos.jpg', true, false, 'Gravy Momos', 4),
  ('best-sellers', 'Paneer Kurkure Afghani', 'Crispy golden crumb-coated paneer momos finished with creamy Afghani drizzle.', 220, null, null, '8 pcs', null, '/images/kurkure-afghani.jpg', true, false, 'Kurkure Afghani', 5),
  ('best-sellers', 'Veg. Kurkure Afghani', 'Crunchy vegetable Kurkure momos tossed with luscious white Afghani cream.', 220, null, null, '8 pcs', null, '/images/kurkure-afghani.jpg', true, false, 'Kurkure Afghani', 6),

  -- KUCH CRUNCHY HO JAYE
  ('kuch-crunchy-ho-jaye', 'Paneer Kurkure Momos', 'Extra-crispy cornflake-crusted paneer momos served with spicy chutney & dip.', null, 120, 160, 'Half / Full', null, '/images/kurkure-momos.jpg', false, false, 'Kurkure Momos', 1),
  ('kuch-crunchy-ho-jaye', 'Veg. Kurkure Momos', 'Golden crunchy vegetable momos bursting with spiced veggies inside.', null, 100, 150, 'Half / Full', null, '/images/kurkure-momos.jpg', false, false, 'Kurkure Momos', 2),

  -- CHEESY MOMOS
  ('cheesy-momos', 'Cheese + Corn Kurkure', 'Crispy golden shell packed with molten cheese and plump sweet corn.', null, 120, 200, 'Half / Full', null, '/images/cheese-corn-kurkure.jpg', true, false, 'Cheesy Momos', 1),

  -- STEAM MOMOS (includes Steam, Fried & Nutri Soya exactly as provided)
  ('steam-momos', 'Veg. Steam Momos', 'Hand-pleated delicate steamed dumplings with fresh seasoned vegetables.', 100, null, null, null, null, '/images/steam-momos.jpg', false, false, 'Steam Momos', 1),
  ('steam-momos', 'Veg. Fried Momos', 'Classic vegetable momos fried crisp and golden, served with fiery chutney.', 110, null, null, null, null, '/images/fried-momos.jpg', false, false, 'Fried Momos', 2),
  ('steam-momos', 'Paneer Steam Momos', 'Soft steamed dumplings stuffed with mildly spiced crumbled paneer.', 120, null, null, null, null, '/images/steam-combo-crop.jpg', false, false, 'Steam Momos', 3),
  ('steam-momos', 'Paneer Fried Momos', 'Crisp golden fried momos generously filled with fresh paneer masala.', 120, null, null, null, null, '/images/fried-momos.jpg', false, false, 'Fried Momos', 4),
  ('steam-momos', 'Nutri (Soya) Steam Momos', 'Light and protein-rich spiced soya granule steamed momos.', 100, null, null, null, null, '/images/steam-combo-crop.jpg', false, false, 'Steam Momos', 5),
  ('steam-momos', 'Nutri (Soya) Fried Momos', 'Golden fried soya granule momos with a crisp bite and savoury filling.', 110, null, null, null, null, '/images/fried-momos.jpg', false, false, 'Fried Momos', 6),

  -- SAMOSA
  ('samosa', 'Aloo Samosa', 'Crisp golden pastry filled with traditional spiced potato masala.', 20, null, null, null, null, '/images/samosa.jpg', false, false, 'Samosa', 1),
  ('samosa', 'Matar Samosa', 'Flaky samosa packed with sweet green peas and warm aromatic spices.', 25, null, null, null, null, '/images/samosa-pexels.jpg', false, false, 'Samosa', 2),
  ('samosa', 'Veg Samosa', 'Crunchy triangular pastry loaded with hearty mixed vegetable stuffing.', 30, null, null, null, null, '/images/samosa-alt.jpg', false, false, 'Samosa', 3),

  -- SPRING ROLL & SIDES
  ('spring-roll-sides', 'Veg. Spring Roll', 'Crisp golden rolls stuffed with stir-fried seasonal vegetables.', 100, null, null, '2 pcs', null, '/images/spring-roll.jpg', false, false, 'Spring Roll', 1),
  ('spring-roll-sides', 'Cheesy Fries', 'Golden crispy fries generously drizzled with creamy melted cheese sauce.', 100, null, null, null, null, '/images/cheesy-fries.jpg', false, false, 'Sides', 2),
  ('spring-roll-sides', 'Peri Peri Fries', 'Hot crunchy fries tossed in bold, tangy peri peri spice seasoning.', 80, null, null, null, null, '/images/peri-peri-fries.jpg', false, false, 'Sides', 3),

  -- TANDOOR KA TADKA
  ('tandoor-ka-tadka', 'Paneer Tandoori Momos', 'Smoky tandoor-roasted paneer momos glazed in bold tikka masala spices.', 260, null, null, null, null, '/images/tandoori-momos.jpg', false, false, 'Tandoori Momos', 1),
  ('tandoor-ka-tadka', 'Veg. Tandoori Momos', 'Flame-charred vegetable momos marinated in spiced yogurt tikka blend.', 240, null, null, null, null, '/images/tandoori-momos.jpg', false, false, 'Tandoori Momos', 2),
  ('tandoor-ka-tadka', 'Tandoori Afghani Paneer', 'Smoky clay-oven paneer momos coated in rich creamy Afghani malai marinade.', 280, null, null, null, null, '/images/afghani-momos.jpg', true, false, 'Tandoori Afghani', 3),
  ('tandoor-ka-tadka', 'Tandoori Afghani Veg. Momos', 'Char-kissed vegetable momos finished in silky creamy Afghani sauce.', 260, null, null, null, null, '/images/afghani-momos.jpg', false, false, 'Tandoori Afghani', 4),

  -- MOMOS COMBOS
  ('momos-combos', 'Veg Momos Combo', 'Our signature 10-piece tasting platter bringing five veg favourites together.', 200, null, null, '10 pcs', array['2 Afghani','2 Gravy','2 Kurkure','2 Steam','2 Fried'], '/images/momos-combo.jpg', true, true, 'Veg Combo', 1),
  ('momos-combos', 'Paneer Momos Combo', 'Grand 10-piece paneer tasting platter crafted for sharing and cravings.', 220, null, null, '10 pcs', array['2 Afghani','2 Gravy','2 Kurkure','2 Steam','2 Fried'], '/images/momos-combo.jpg', true, true, 'Paneer Combo', 2)
) as v(slug, name, description, price, half_price, full_price, serving_note, combo_includes, image_url, is_best_seller, is_combo, tag_label, sort_order)
join cat c on c.slug = v.slug
where not exists (
  select 1 from public.menu_items m where m.name = v.name and m.category_id = c.id
);
