export const ITEM_CATEGORIES = ['Cars', 'Tech', 'Home', 'Fashion', 'Sports', 'Books'] as const;

export const SERVICE_CATEGORIES = [
  'Plumbing',
  'Electrical',
  'Cleaning',
  'Tutoring',
  'Beauty',
  'Repairs',
  'Transport',
] as const;

export type ListingKind = 'item' | 'service';
export type PriceUnit = 'fixed' | 'from' | 'hour';
