import { catalog } from './catalog';

export type CategoryId = keyof typeof catalog;

export const menuGroups = [
  { id: 'broaster-y-carta', name: 'Broaster y Carta' },
  { id: 'parrillas-y-cilindro', name: 'Parrillas y Cilindro' },
] as const;
export type MenuGroupId = typeof menuGroups[number]['id'];

export interface ProductOptionGroup {
  id: string;
  label: string;
  type: 'single' | 'multiple' | 'toggle';
  required?: boolean;
  choices: { id: string; label: string; priceDelta: number }[];
}

export interface Product {
  id: string;
  categoryId: CategoryId;
  name: string;
  description?: string;
  subgroup?: string;
  price: number | null;
  optionGroups?: ProductOptionGroup[];
  allowAdditionals?: boolean;
  available?: boolean;
}

const broasterNote = 'Incluye papas y ensalada. Puedes incluir arroz o convertirlo en salchibroaster por S/ 2.50.';
const grillNote = 'En los platos con selector, elige papas fritas o sancochadas. Incluyen ensalada y puedes incluir arroz.';
export const categories: { id: CategoryId; name: string; menuGroup: MenuGroupId; short?: string; note?: string }[] = [
  { id: 'broaster', menuGroup: 'broaster-y-carta', name: 'Broaster', note: broasterNote },
  { id: 'promo-broaster', menuGroup: 'broaster-y-carta', name: 'Promo Broaster', short: 'Promos', note: broasterNote },
  { id: 'mostritos', menuGroup: 'broaster-y-carta', name: 'Mostritos' },
  { id: 'salchipapas', menuGroup: 'broaster-y-carta', name: 'Salchipapas' },
  { id: 'hamburguesas', menuGroup: 'broaster-y-carta', name: 'Hamburguesas caseras', short: 'Hamburguesas' },
  { id: 'sandwiches', menuGroup: 'broaster-y-carta', name: 'Sándwiches', note: 'Elige tus papas y si lo prefieres con lechuga y tomate.' },
  { id: 'enchiladas', menuGroup: 'broaster-y-carta', name: 'Enchiladas', note: 'Tortilla artesanal con frijoles, papas y guacamole.' },
  { id: 'alitas', menuGroup: 'broaster-y-carta', name: 'Alitas de sabores', short: 'Alitas', note: 'Todas las porciones vienen con papas. Elige entre siete sabores.' },
  { id: 'tequenos', menuGroup: 'broaster-y-carta', name: 'Tequeños', note: 'Elige el relleno. Incluye guacamole.' },
  { id: 'caldos', menuGroup: 'broaster-y-carta', name: 'Caldos' },
  { id: 'platos-carta', menuGroup: 'broaster-y-carta', name: 'Platos a la carta', short: 'A la carta' },
  { id: 'bebidas', menuGroup: 'broaster-y-carta', name: 'Bebidas' },
  { id: 'adicionales', menuGroup: 'broaster-y-carta', name: 'Adicionales' },
  { id: 'pollo-parrilla', menuGroup: 'parrillas-y-cilindro', name: 'Pollo a la parrilla', note: grillNote },
  { id: 'parrillas-anticuchos', menuGroup: 'parrillas-y-cilindro', name: 'Carnes y anticuchos', note: grillNote },
  { id: 'cilindro', menuGroup: 'parrillas-y-cilindro', name: 'Cilindro' },
  { id: 'adicionales-parrilla', menuGroup: 'parrillas-y-cilindro', name: 'Adicionales de parrilla' },
];

function single(id: string, label: string, choices: Record<string, string>, required = false): ProductOptionGroup {
  return {
    id, label, type: 'single', required,
    choices: Object.entries(choices).map(([id, label]) => ({ id, label, priceDelta: 0 })),
  };
}

function toggle(id: string, label: string, priceDelta = 0): ProductOptionGroup {
  return { id, label, type: 'toggle', choices: [{ id, label, priceDelta }] };
}

const riceOption = toggle('arroz', 'Incluir arroz');
const broasterOptions = [
  toggle('salchi', 'Convertir en salchibroaster', 2.5),
  riceOption,
];
const grillOptions = [
  single('papas', 'Tipo de papas', { fritas: 'Papas fritas', sancochadas: 'Papas sancochadas' }, true),
  riceOption,
];

const sandwichOptions = [
  single('papas', 'Tipo de papas', { hilo: 'Papas al hilo', mixta: 'Mixta', sin: 'Sin papas' }, true),
  toggle('verduras', 'Con lechuga y tomate'),
];

const lettuce = toggle('lechuga', 'Con lechuga');
const enchiladaOptions = [
  single('proteina', 'Elige 1 proteína', {
    deshilachado: 'Pollo deshilachado', crispy: 'Pollo crispy', carne: 'Carne', chorizo: 'Chorizo',
  }, true),
  lettuce,
];
const cylinderSide = single('guarnicion', 'Guarnición', { arroz: 'Arroz', ensalada: 'Ensalada' });

const categoryOptions: Partial<Record<CategoryId, ProductOptionGroup[]>> = {
  broaster: broasterOptions,
  'promo-broaster': broasterOptions,
  sandwiches: sandwichOptions,
  'platos-carta': [toggle('a-lo-pobre', 'A lo pobre', 5)],
  'pollo-parrilla': grillOptions,
  'parrillas-anticuchos': grillOptions,
  tequenos: [single('relleno', 'Relleno', { queso: 'De queso', pollo: 'De pollo al cilindro' }, true)],
  enchiladas: [lettuce],
  alitas: [single('salsa', 'Salsa', {
    acevichadas: 'Acevichadas', bbq: 'BBQ', 'bbq-picantes': 'BBQ Picantes',
    picantes: 'Picantes', mostaza: 'Mostaza', miel: 'Miel', crunchy: 'Crunchy',
  }, true)],
};

const productOptions: Record<string, ProductOptionGroup[]> = {
  'enchiladas-clasica': enchiladaOptions,
  'enchiladas-especial': enchiladaOptions,
  'parrillas-anticuchos-churrasco-de-pollo': [],
  'parrillas-anticuchos-filete-de-pollo-deshuesado': [],
  'parrillas-anticuchos-porcion-brocheta': [],
  'parrillas-anticuchos-1-4-pollo-al-cilindro': [cylinderSide],
  'parrillas-anticuchos-250-gr-de-chancho-al-cilindro': [cylinderSide],
};

const categoriesWithExtras = new Set<CategoryId>(['salchipapas', 'hamburguesas', 'sandwiches']);

export const products: Product[] = categories.flatMap(({ id }) =>
  catalog[id].map((item) => ({
    ...item,
    categoryId: id,
    optionGroups: 'subgroup' in item && item.subgroup === 'Guarniciones'
      ? undefined
      : productOptions[item.id] ?? categoryOptions[id],
    allowAdditionals: categoriesWithExtras.has(id),
  })),
);

export const productsById = new Map(products.map((product) => [product.id, product]));
export const additionals = products.filter((product) => product.categoryId === 'adicionales');

export function selectedOptionLabels(product: Product, selected: Record<string, string[]>) {
  return (product.optionGroups ?? []).flatMap((group) =>
    group.choices.filter(({ id }) => selected[group.id]?.includes(id)).map(({ label }) => label),
  );
}

export function needsConfiguration(product: Product) {
  return product.price === null || Boolean(product.optionGroups?.length || product.allowAdditionals);
}

export function orderName(product: Product) {
  const categoryPrefix: Partial<Record<CategoryId, string>> = {
    broaster: 'Broaster', 'promo-broaster': 'Promo Broaster', alitas: 'Alitas',
    'pollo-parrilla': 'Pollo a la parrilla', tequenos: 'Tequeños', enchiladas: 'Enchilada', hamburguesas: 'Hamburguesa', sandwiches: 'Sándwich',
  };
  const prefix = categoryPrefix[product.categoryId];
  return prefix && !product.name.startsWith('Pan ') ? `${prefix} · ${product.name}` : product.name;
}

export function soles(amount: number) {
  return `S/ ${amount.toFixed(2)}`;
}
