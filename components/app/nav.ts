import {
  LayoutDashboard,
  MessageSquare,
  Target,
  PieChart,
  CreditCard,
  Wallet,
  Settings,
  type LucideIcon,
} from "lucide-react";

/** The logged-in app's primary navigation (used by the sidebar + mobile nav). */
export const APP_NAV: { label: string; href: string; Icon: LucideIcon }[] = [
  { label: "Dashboard", href: "/dashboard", Icon: LayoutDashboard },
  { label: "Chat", href: "/chat", Icon: MessageSquare },
  { label: "Goals", href: "/goals", Icon: Target },
  { label: "Spending", href: "/spending", Icon: PieChart },
  { label: "Debt", href: "/debt", Icon: CreditCard },
  { label: "Net worth", href: "/dashboard/networth", Icon: Wallet },
  { label: "Settings", href: "/settings", Icon: Settings },
];
