export type ShopKind = 'face' | 'frame' | 'bg';

export interface ShopItem {
  id: string;
  kind: ShopKind;
  name: string;
  price: number;
  /** Nível mínimo para comprar. */
  minLevel?: number;
  /** Emoji (personagem) ou cor (moldura e fundo). */
  value: string;
}

export const SHOP: ShopItem[] = [
  { id: 'face-panda', kind: 'face', name: 'Panda', price: 60, value: '🐼' },
  { id: 'face-raposa', kind: 'face', name: 'Raposa', price: 80, value: '🦊' },
  { id: 'face-robo', kind: 'face', name: 'Robô', price: 100, value: '🤖' },
  { id: 'face-lobo', kind: 'face', name: 'Lobo', price: 120, value: '🐺' },
  { id: 'face-unicornio', kind: 'face', name: 'Unicórnio', price: 120, value: '🦄' },
  { id: 'face-aguia', kind: 'face', name: 'Águia', price: 150, value: '🦅' },
  { id: 'face-ninja', kind: 'face', name: 'Ninja', price: 180, minLevel: 5, value: '🥷' },
  { id: 'face-leao', kind: 'face', name: 'Leão', price: 200, minLevel: 6, value: '🦁' },
  { id: 'face-mago', kind: 'face', name: 'Mago', price: 220, minLevel: 8, value: '🧙' },
  { id: 'face-heroi', kind: 'face', name: 'Super-herói', price: 300, minLevel: 10, value: '🦸' },
  { id: 'face-dragao', kind: 'face', name: 'Dragão', price: 500, minLevel: 15, value: '🐉' },
  { id: 'frame-bronze', kind: 'frame', name: 'Bronze', price: 40, value: '#CD7F32' },
  { id: 'frame-prata', kind: 'frame', name: 'Prata', price: 80, value: '#C9D1E0' },
  { id: 'frame-fogo', kind: 'frame', name: 'Fogo', price: 120, value: '#FF7A1A' },
  { id: 'frame-neon', kind: 'frame', name: 'Neon', price: 120, value: '#22D3EE' },
  { id: 'frame-ouro', kind: 'frame', name: 'Ouro', price: 200, minLevel: 8, value: '#FFC93C' },
  { id: 'frame-lenda', kind: 'frame', name: 'Lendária', price: 400, minLevel: 12, value: '#FF5CF0' },
  { id: 'bg-oceano', kind: 'bg', name: 'Oceano', price: 50, value: '#0E3A4F' },
  { id: 'bg-floresta', kind: 'bg', name: 'Floresta', price: 50, value: '#123D2A' },
  { id: 'bg-vulcao', kind: 'bg', name: 'Vulcão', price: 90, value: '#4A1A12' },
  { id: 'bg-galaxia', kind: 'bg', name: 'Galáxia', price: 150, minLevel: 6, value: '#2A1450' },
  { id: 'bg-ouro', kind: 'bg', name: 'Tesouro', price: 250, minLevel: 10, value: '#4A3A10' },
];

export const shopItem = (id?: string) => SHOP.find((i) => i.id === id);

export type BuyError = 'ja-tem' | 'nivel' | 'moedas' | 'nao-existe';

export function canBuy(id: string, coins: number, level: number, owned: string[]): BuyError | null {
  const item = shopItem(id);
  if (!item) return 'nao-existe';
  if (owned.includes(id)) return 'ja-tem';
  if (item.minLevel && level < item.minLevel) return 'nivel';
  if (coins < item.price) return 'moedas';
  return null;
}
