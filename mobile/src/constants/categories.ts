import { ArrowLeftRight, Banknote, Car, Coffee, CircleEllipsis, Receipt, Repeat, ShoppingBag, Wallet, type LucideIcon } from 'lucide-react-native';
import type { Category } from '@/types';

export const CATEGORY: Record<Category, { label: string; icon: LucideIcon }> = {
  transfer: { label: 'Transfer', icon: ArrowLeftRight },
  income: { label: 'Income', icon: Banknote },
  topup: { label: 'Top-up', icon: Wallet },
  food: { label: 'Food & drink', icon: Coffee },
  transport: { label: 'Transport', icon: Car },
  shopping: { label: 'Shopping', icon: ShoppingBag },
  subscriptions: { label: 'Subscriptions', icon: Repeat },
  bills: { label: 'Bills', icon: Receipt },
  other: { label: 'Other', icon: CircleEllipsis },
};
