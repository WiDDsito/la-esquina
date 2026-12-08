import { catalog } from './catalog';

export type CategoryId = keyof typeof catalog;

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
  price: number;
  optionGroups?: ProductOptionGroup[];
  allowAdditionals?: boolean;
  available?: boolean;
}

const broasterNote = 'Conviértelo en Salchi Broaster por S/ 2.00. Puedes añadir arroz y ensalada.';
export const categories: { id: CategoryId; name: string; short?: string; note?: string }[] = [
  { id: 'broaster', name: 'Broaster', note: broasterNote },
  { id: 'promo-broaster', name: 'Promo Broaster', short: 'Promos', note: broasterNote },
  { id: 'mostritos', name: 'Mostritos' },
  { id: 'salchipapas', name: 'Salchipapas' },
  { id: 'hamburguesas', name: 'Hamburguesas caseras', short: 'Hamburguesas' },
  { id: 'sandwiches', name: 'Sándwiches', note: 'Elige tus papas y si lo prefieres con lechuga y tomate.' },
  { id: 'enchiladas', name: 'Enchiladas', note: 'Tortilla artesanal con frijoles, papas y guacamole.' },
  { id: 'alitas', name: 'Alitas de sabores', short: 'Alitas', note: 'Todas las porciones vienen con papas. Elige entre siete sabores.' },
  { id: 'tequenos', name: 'Tequeños', note: 'De queso con guacamole.' },
  { id: 'parrillas-anticuchos', name: 'Parrillas y anticuchos', short: 'Parrillas' },
  { id: 'caldos', name: 'Caldos' },
  { id: 'platos-carta', name: 'Platos a la carta', short: 'A la carta' },
  { id: 'bebidas', name: 'Bebidas' },
  { id: 'adicionales', name: 'Adicionales' },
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

const broasterOptions = [
  toggle('salchi', 'Convertir en Salchi Broaster (con papas)', 2),
  single('acompanamiento', 'Acompañamiento', { sin: 'Sin arroz ni ensalada', con: 'Con arroz y ensalada' }),
];

const sandwichOptions = [
  single('papas', 'Tipo de papas', { hilo: 'Papas al hilo', mixta: 'Mixta', sin: 'Sin papas' }, true),
  toggle('verduras', 'Con lechuga y tomate'),
];

const lettuce = toggle('lechuga', 'Con lechuga');
const cylinderSide = single('guarnicion', 'Guarnición', { arroz: 'Arroz', ensalada: 'Ensalada' });

const categoryOptions: Partial<Record<CategoryId, ProductOptionGroup[]>> = {
  broaster: broasterOptions,
  'promo-broaster': broasterOptions,
  sandwiches: sandwichOptions,
  enchiladas: [lettuce],
  alitas: [single('salsa', 'Salsa', {
    acevichadas: 'Acevichadas', bbq: 'BBQ', 'bbq-picantes': 'BBQ Picantes',
    picantes: 'Picantes', mostaza: 'Mostaza', miel: 'Miel', crunchy: 'Crunchy',
  }, true)],
};

const productOptions: Record<string, ProductOptionGroup[]> = {
  'enchiladas-especial': [
    single('proteina', 'Proteína', {
      carne: 'Carne', crispy: 'Crispy', chorizo: 'Chorizo', deshilachado: 'Deshilachado',
    }, true),
    lettuce,
  ],
  'parrillas-anticuchos-churrasco-supremo': [single('guarnicion', 'Guarnición', {
    choclo: 'Papas, choclo y ensalada', arroz: 'Papas y arroz',
  }, true)],
  'parrillas-anticuchos-1-4-pollo-al-cilindro': [cylinderSide],
  'parrillas-anticuchos-250-gr-de-chancho-al-cilindro': [cylinderSide],
};

const categoriesWithExtras = new Set<CategoryId>(['salchipapas', 'hamburguesas', 'sandwiches']);

export const products: Product[] = categories.flatMap(({ id }) =>
  catalog[id].map((item) => ({
    ...item,
    categoryId: id,
    optionGroups: productOptions[item.id] ?? categoryOptions[id],
    allowAdditionals: categoriesWithExtras.has(id),
  })),
);

export const productsById = new Map(products.map((product) => [product.id, product]));
export const additionals = products.filter((product) => product.categoryId === 'adicionales');

export function needsConfiguration(product: Product) {
  return Boolean(product.optionGroups?.length || product.allowAdditionals);
}

export function orderName(product: Product) {
  const categoryPrefix: Partial<Record<CategoryId, string>> = {
    broaster: 'Broaster', 'promo-broaster': 'Promo Broaster', alitas: 'Alitas',
    tequenos: 'Tequeños', enchiladas: 'Enchilada', hamburguesas: 'Hamburguesa', sandwiches: 'Sándwich',
  };
  const prefix = categoryPrefix[product.categoryId];
  return prefix && !product.name.startsWith('Pan ') ? `${prefix} · ${product.name}` : product.name;
}

export function soles(amount: number) {
  return `S/ ${amount.toFixed(2)}`;
}
