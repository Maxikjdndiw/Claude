// Demo wardrobe written to the store on first use. Images are static files in public/demo.
const ALL = ['fruehling', 'sommer', 'herbst', 'winter'];

const demo = (id, file, tags) => ({
  id: `demo-${id}`,
  demo: true,
  image: `/demo/${file}`,
  createdAt: '2026-01-01T00:00:00.000Z',
  secondary_colors: [],
  style_tags: [],
  ...tags,
});

export const SEED_ITEMS = [
  demo('01', 'tee-white.svg', { name: 'Weißes T-Shirt', category: 'top', main_color: 'weiss', pattern: 'uni', material: 'baumwolle', seasons: ['fruehling', 'sommer', 'herbst'], formality: 1, style_tags: ['basic', 'minimal'] }),
  demo('02', 'knit-cream.svg', { name: 'Strickpulli Creme', category: 'top', main_color: 'creme', pattern: 'uni', material: 'wolle', seasons: ['herbst', 'winter'], formality: 2, style_tags: ['cozy', 'minimal'] }),
  demo('03', 'tee-stripe.svg', { name: 'Ringelshirt', category: 'top', main_color: 'weiss', secondary_colors: ['navy'], pattern: 'gestreift', material: 'baumwolle', seasons: ['fruehling', 'sommer', 'herbst'], formality: 2, style_tags: ['french', 'basic'] }),
  demo('04', 'jeans-denim.svg', { name: 'Straight Jeans', category: 'bottom', main_color: 'denim', pattern: 'uni', material: 'denim', seasons: ALL, formality: 2, style_tags: ['basic', 'casual'] }),
  demo('05', 'trousers-taupe.svg', { name: 'Stoffhose Taupe', category: 'bottom', main_color: 'taupe', pattern: 'uni', material: 'wollmix', seasons: ['fruehling', 'herbst', 'winter'], formality: 3, style_tags: ['klassisch', 'minimal'] }),
  demo('06', 'skirt-black.svg', { name: 'Midirock Schwarz', category: 'bottom', main_color: 'schwarz', pattern: 'uni', material: 'viskose', seasons: ['fruehling', 'herbst', 'winter'], formality: 3, style_tags: ['minimal', 'elegant'] }),
  demo('07', 'dress-black.svg', { name: 'Slipdress Schwarz', category: 'dress', main_color: 'schwarz', pattern: 'uni', material: 'satin', seasons: ['fruehling', 'sommer', 'herbst'], formality: 4, style_tags: ['elegant', 'minimal'] }),
  demo('08', 'dress-cream.svg', { name: 'Sommerkleid Creme', category: 'dress', main_color: 'creme', pattern: 'uni', material: 'leinen', seasons: ['sommer', 'fruehling'], formality: 2, style_tags: ['romantisch', 'casual'] }),
  demo('09', 'trench-beige.svg', { name: 'Trenchcoat', category: 'outerwear', main_color: 'beige', pattern: 'uni', material: 'baumwolle', seasons: ['fruehling', 'herbst'], formality: 3, style_tags: ['klassisch', 'minimal'] }),
  demo('10', 'jacket-denim.svg', { name: 'Jeansjacke', category: 'outerwear', main_color: 'denim', pattern: 'uni', material: 'denim', seasons: ['fruehling', 'sommer', 'herbst'], formality: 1, style_tags: ['casual', 'basic'] }),
  demo('11', 'sneakers-white.svg', { name: 'Weiße Sneaker', category: 'shoes', main_color: 'weiss', pattern: 'uni', material: 'leder', seasons: ALL, formality: 1, style_tags: ['basic', 'casual'] }),
  demo('12', 'loafers-brown.svg', { name: 'Loafer Braun', category: 'shoes', main_color: 'braun', pattern: 'uni', material: 'leder', seasons: ['fruehling', 'herbst', 'winter'], formality: 3, style_tags: ['klassisch'] }),
  demo('13', 'bag-brown.svg', { name: 'Ledertasche', category: 'accessory', main_color: 'braun', pattern: 'uni', material: 'leder', seasons: ALL, formality: 3, style_tags: ['klassisch', 'minimal'] }),
  demo('14', 'scarf-cream.svg', { name: 'Schal Creme', category: 'accessory', main_color: 'creme', pattern: 'uni', material: 'wolle', seasons: ['herbst', 'winter'], formality: 2, style_tags: ['cozy'] }),
];
