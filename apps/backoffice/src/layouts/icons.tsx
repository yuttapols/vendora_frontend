import {
  Boxes,
  ChartColumn,
  Clock,
  HeartHandshake,
  LayoutDashboard,
  LayoutGrid,
  ListOrdered,
  Package,
  Palette,
  QrCode,
  Receipt,
  ScrollText,
  SlidersHorizontal,
  SquareDashed,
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
  hours: Clock,
  catalog: Package,
  stock: Boxes,
  reports: ChartColumn,
  customers: HeartHandshake,
  staff: UserCog,
  settings: Settings,
  palette: Palette,
  controls: SlidersHorizontal,
  states: SquareDashed,
};

export function MenuIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? LayoutDashboard;
  return <Icon aria-hidden className={className ?? 'size-5 shrink-0'} />;
}
