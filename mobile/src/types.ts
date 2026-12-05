export interface ListItem {
  id: string;
  name: string;
  quantity: number;
  unit: string | null;
  category: string | null;
  isPurchased: boolean;
}

export interface ShoppingList {
  id: string;
  name: string;
  items: ListItem[];
}
