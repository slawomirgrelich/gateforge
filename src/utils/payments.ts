/**
 * Płatności – WYŁĄCZNIE TRYB TESTOWY (symulacja, żadnych prawdziwych transakcji).
 *
 * Czysty interfejs pod podmianę na Stripe Checkout / Google Play Billing:
 * wystarczy zastąpić ciało `purchaseProduct` wywołaniem backendu/SDK i zwrócić
 * ten sam `PurchaseResult`. Moduł nie zna stanu gry – przyznawaniem nagród
 * zajmuje się wywołujący po `ok === true`.
 */

export type ProductId = 'noads' | 'smith_pack' | 'archmage_chest';

export interface Product {
  id: ProductId;
  name: string;
  /** Cena wyświetlana (PLN). */
  price: string;
  badge?: string;
  /** Jednorazowy zakup (oznaczany jako POSIADANE) */
  oneTime: boolean;
  lines: string[];
}

export const PRODUCTS: Product[] = [
  {
    id: 'noads', name: 'PAKIET BEZ REKLAM (NO-ADS)', price: '19,99 zł', badge: 'BESTSELLER', oneTime: true,
    lines: ['Nagrody z reklam odbierasz natychmiast', 'Stały bonus +15% złota'],
  },
  {
    id: 'smith_pack', name: 'PAKIET STARTOWY KOWALA', price: '14,99 zł', oneTime: true,
    lines: ['+5 Zwojów Ochrony', '+20 Ulepszaczy', '+5000 Złota'],
  },
  {
    id: 'archmage_chest', name: 'SKRZYNIA ARCYMISTRZA', price: '29,99 zł', badge: 'NAJLEPSZA WARTOŚĆ', oneTime: false,
    lines: ['+15 Zwojów Ochrony', '+50 Ulepszaczy', '+10 Dusz Bossów'],
  },
];

export interface PurchaseResult {
  ok: boolean;
  productId: ProductId;
  /** true = zakup symulowany (tryb testowy) */
  simulated: boolean;
}

type Confirm = (product: Product) => Promise<boolean>;
let confirmUi: Confirm | null = null;

/** UI rejestruje tu modal potwierdzenia (tryb testowy). */
export function registerCheckoutUi(fn: Confirm | null) {
  confirmUi = fn;
}

export async function purchaseProduct(productId: ProductId): Promise<PurchaseResult> {
  const product = PRODUCTS.find((p) => p.id === productId);
  if (!product) return { ok: false, productId, simulated: true };
  // TODO: tutaj Stripe Checkout / Google Play Billing zamiast modalu testowego.
  const ok = confirmUi ? await confirmUi(product) : false;
  return { ok, productId, simulated: true };
}
