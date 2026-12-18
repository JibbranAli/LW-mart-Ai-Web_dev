// Describes which filters and product attributes each category group uses.
// A category points to a group through its `filterGroup` field. To support a new
// kind of category (e.g. Books) add a group here. No other code needs to change.

export const MATERIALS = ['Cotton', 'Polyester', 'Denim', 'Linen', 'Wool', 'Silk'];
export const FITS = ['Slim Fit', 'Regular Fit', 'Relaxed Fit', 'Straight Fit', 'Skinny Fit'];

export const FILTER_GROUPS = {
  mobile: {
    sizeLabel: 'Storage',
    sizeAttr: 'storage',
    filters: [
      { key: 'ram', label: 'RAM' },
      { key: 'storage', label: 'Internal Storage' },
      { key: 'processor', label: 'Processor' },
      { key: 'battery', label: 'Battery Capacity' },
      { key: 'screenSize', label: 'Screen Size' },
      { key: 'os', label: 'Operating System' },
      { key: 'color', label: 'Colour' },
    ],
    fields: [
      { key: 'ram', label: 'RAM', placeholder: '8 GB' },
      { key: 'processor', label: 'Processor', placeholder: 'Snapdragon 8 Gen 3' },
      { key: 'battery', label: 'Battery capacity', placeholder: '5000 mAh' },
      { key: 'screenSize', label: 'Screen size', placeholder: '6.7 inch' },
      { key: 'os', label: 'Operating system', placeholder: 'Android 14' },
    ],
  },
  laptop: {
    sizeLabel: 'SSD Storage',
    sizeAttr: 'storage',
    filters: [
      { key: 'processor', label: 'Processor' },
      { key: 'ram', label: 'RAM' },
      { key: 'storage', label: 'SSD Storage' },
      { key: 'graphics', label: 'Graphics Card' },
      { key: 'screenSize', label: 'Screen Size' },
      { key: 'os', label: 'Operating System' },
    ],
    fields: [
      { key: 'processor', label: 'Processor', placeholder: 'Intel Core i5-13420H' },
      { key: 'ram', label: 'RAM', placeholder: '16 GB' },
      { key: 'graphics', label: 'Graphics card', placeholder: 'NVIDIA RTX 4050' },
      { key: 'screenSize', label: 'Screen size', placeholder: '15.6 inch' },
      { key: 'os', label: 'Operating system', placeholder: 'Windows 11' },
    ],
  },
  clothing: {
    sizeLabel: 'Size',
    sizeAttr: 'size',
    filters: [
      { key: 'gender', label: 'Gender' },
      { key: 'material', label: 'Fabric & Material', fixedOptions: MATERIALS },
      { key: 'size', label: 'Size' },
      { key: 'color', label: 'Colour' },
      { key: 'fit', label: 'Fit Type' },
    ],
    fields: [
      { key: 'gender', label: 'Gender', options: ['Men', 'Women', 'Unisex'] },
      { key: 'material', label: 'Fabric & material', options: MATERIALS },
      { key: 'fit', label: 'Fit type', options: FITS },
    ],
  },
};

export const DEFAULT_GROUP = { sizeLabel: 'Option', sizeAttr: 'size', filters: [], fields: [] };

export const getFilterGroup = (key) => FILTER_GROUPS[key] || DEFAULT_GROUP;

export const RATING_OPTIONS = [4, 3, 2];
export const DISCOUNT_OPTIONS = [10, 20, 30, 40, 50];
