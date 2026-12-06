// Public configuration. These values are safe to publish: access is enforced by
// database row-level security and the upload function's sign-in check.
export const NEON_DATABASE_URL = 'https://ep-sparkling-grass-bhntqi5f.c-10.eu-central-1.aws.neon.tech/neondb';
export const NEON_AUTH_URL = 'https://ep-sparkling-grass-bhntqi5f.neonauth.c-10.eu-central-1.aws.neon.tech/neondb/auth';
export const NEON_DATA_API_URL = 'https://ep-sparkling-grass-bhntqi5f.apirest.c-10.eu-central-1.aws.neon.tech/neondb/rest/v1';
export const UPLOAD_URL = 'https://br-mute-darkness-bhu5j5vi-upload.compute.c-10.eu-central-1.aws.neon.tech/';

export const BRAND = {
  name: 'JLn AgriHub',
  tagline: 'Growing Agriculture. Connecting Markets. Empowering Communities.',
  email: 'jnyoape@gmail.com',
  country: 'Ghana',
  currency: 'GHS',
};

export const REGIONS = [
  { name: 'Ahafo', lat: 6.80, lon: -2.52, zone: 'south' },
  { name: 'Ashanti', lat: 6.69, lon: -1.62, zone: 'south' },
  { name: 'Bono', lat: 7.34, lon: -2.33, zone: 'middle' },
  { name: 'Bono East', lat: 7.59, lon: -1.94, zone: 'middle' },
  { name: 'Central', lat: 5.11, lon: -1.25, zone: 'south' },
  { name: 'Eastern', lat: 6.09, lon: -0.26, zone: 'south' },
  { name: 'Greater Accra', lat: 5.60, lon: -0.19, zone: 'coastal' },
  { name: 'North East', lat: 10.53, lon: -0.37, zone: 'north' },
  { name: 'Northern', lat: 9.40, lon: -0.84, zone: 'north' },
  { name: 'Oti', lat: 8.07, lon: 0.18, zone: 'middle' },
  { name: 'Savannah', lat: 9.08, lon: -1.82, zone: 'north' },
  { name: 'Upper East', lat: 10.79, lon: -0.85, zone: 'north' },
  { name: 'Upper West', lat: 10.06, lon: -2.50, zone: 'north' },
  { name: 'Volta', lat: 6.60, lon: 0.47, zone: 'south' },
  { name: 'Western', lat: 4.93, lon: -1.76, zone: 'south' },
  { name: 'Western North', lat: 6.21, lon: -2.49, zone: 'south' },
];

export const UNITS = ['kg', 'bag', 'crate', 'basket', 'bunch', 'tuber', 'piece', 'tray', 'litre', 'tonne', 'bird', 'animal', 'hour', 'day', 'acre', 'trip'];

export const FARM_TYPES = ['crops', 'vegetables', 'fruits', 'livestock', 'poultry', 'fish', 'mixed'];
export const BUYER_TYPES = ['individual', 'retailer', 'restaurant', 'wholesaler', 'processor', 'other'];

export const STATUSES = ['pending', 'accepted', 'rejected', 'negotiating', 'confirmed', 'processing', 'ready_for_collection', 'dispatched', 'completed', 'cancelled'];

// Which status changes each party may make (mirrors the database rules).
export const SELLER_MOVES = {
  pending: ['accepted', 'negotiating', 'rejected'],
  negotiating: ['accepted', 'rejected'],
  accepted: ['negotiating', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['ready_for_collection', 'dispatched', 'cancelled'],
  ready_for_collection: ['completed'],
  dispatched: ['completed'],
};
export const BUYER_MOVES = {
  pending: ['cancelled'],
  accepted: ['confirmed', 'cancelled'],
  negotiating: ['confirmed', 'cancelled'],
  confirmed: ['cancelled'],
};

export const ARTICLE_CATEGORIES = ['farming_guides', 'crop_production', 'soil', 'pests', 'livestock', 'post_harvest', 'agribusiness', 'tutorials', 'news'];

// Original JLn AgriHub imagery (hosted in the original app's public media library).
const M = (id) => `https://media.base44.com/images/public/6a81ed0fa8d39afcc03fc093/${id}_generated_image.png`;
export const IMAGES = {
  hero: M('6d53c96ec'),
  founder: 'https://base44.app/api/apps/6a81ed0fa8d39afcc03fc093/files/mp/public/6a81ed0fa8d39afcc03fc093/4894ebcacaf6ffdf9e16a5e1ba82fe13_joshua-likem-nyoape.jpg',
  farmCover: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=600&q=70',
};
export const FOUNDER_NAME = 'Joshua Likem Nyoape';

// Security guard function: 5-attempt sign-in lockout and admin email verification.
export const GUARD_URL = 'https://br-mute-darkness-bhu5j5vi-guard.compute.c-10.eu-central-1.aws.neon.tech/';
