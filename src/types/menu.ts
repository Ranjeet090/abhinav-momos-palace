export type FilterGroup = 'best-sellers' | 'momos' | 'snacks' | 'combos';

export type MenuFilterKey = 'all' | 'best-sellers' | 'momos' | 'snacks' | 'combos';

export interface Category {
  id: string;
  name: string;
  slug: string;
  filter_group: FilterGroup;
  description?: string | null;
  image_url?: string | null;
  is_enabled: boolean;
  sort_order: number;
}

export interface MenuItem {
  id: string;
  category_id: string;
  name: string;
  description?: string | null;
  price?: number | null;
  half_price?: number | null;
  full_price?: number | null;
  serving_note?: string | null;
  combo_includes?: string[] | null;
  image_url?: string | null;
  is_vegetarian?: boolean;
  is_best_seller: boolean;
  is_available: boolean;
  is_combo: boolean;
  tag_label?: string | null;
  offer_label?: string | null;
  offer_price?: number | null;
  discount_amount?: number | null;
  sort_order: number;
  updated_at?: string;
}

export interface RestaurantSettings {
  id: number;
  restaurant_name: string;
  tagline: string;
  greeting: string;
  phone: string;
  whatsapp_number: string;
  address: string;
  google_maps_url: string;
  instagram_url: string;
  facebook_url: string;
  opening_hours: string;
  description?: string;
  logo_url?: string | null;
  cover_image_url?: string | null;
}

export interface FeaturedCategoryCard {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  targetSectionSlug: string;
  searchHint?: string;
}

export type DataSource = 'supabase' | 'seed';

export interface MenuPayload {
  categories: Category[];
  items: MenuItem[];
  settings: RestaurantSettings;
  source: DataSource;
  warning?: string;
}
