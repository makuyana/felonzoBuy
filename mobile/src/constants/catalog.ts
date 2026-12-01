export const ITEM_CATEGORIES = ['Cars', 'Tech', 'Home', 'Fashion', 'Sports', 'Books', 'Other'] as const;

export const SERVICE_CATEGORIES = [
  'Plumbing',
  'Electrical',
  'Cleaning',
  'Tutoring',
  'Beauty',
  'Repairs',
  'Transport',
  'Other',
] as const;

export type ListingKind = 'item' | 'service';
export type PriceUnit = 'fixed' | 'from' | 'hour';
