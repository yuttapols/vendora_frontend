import {
  Boxes,
  ChartColumn,
  HeartHandshake,
  LayoutDashboard,
  LayoutGrid,
  ListOrdered,
  Package,
  QrCode,
  Receipt,
  ScrollText,
  Server,
  Settings,
  Store,
  UserCog,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  store: Store,
  users: Users,
  audit: ScrollText,
  system: Server,
  queue: ListOrdered,
  tables: LayoutGrid,
  qr: QrCode,
  orders: Receipt,
  payments: Wallet,
  catalog: Package,
  stock: Boxes,
  reports: ChartColumn,
  customers: HeartHandshake,
  staff: UserCog,
  settings: Settings,
};

export function MenuIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? LayoutDashboard;
  return <Icon aria-hidden className={className ?? 'size-5 shrink-0'} />;
}
