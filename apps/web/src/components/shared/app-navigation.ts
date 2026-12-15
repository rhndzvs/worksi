import {
  ArrowDownToLine,
  BriefcaseBusiness,
  FileText,
  LayoutDashboard,
  ListChecks,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavigationItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

export interface NavigationGroup {
  label: string;
  items: NavigationItem[];
}

export const APP_NAVIGATION: NavigationGroup[] = [
  {
    label: "Overview",
    items: [
      { href: "/app", label: "Dashboard", icon: LayoutDashboard, exact: true },
    ],
  },
  {
    label: "Job search",
    items: [
      { href: "/app/applications", label: "Applications", icon: BriefcaseBusiness },
      { href: "/app/tasks", label: "Tasks", icon: ListChecks },
      { href: "/app/contacts", label: "Contacts", icon: Users },
    ],
  },
  {
    label: "Library",
    items: [
      { href: "/app/documents", label: "Documents", icon: FileText },
      { href: "/app/data-export", label: "Data export", icon: ArrowDownToLine },
    ],
  },
  {
    label: "Account",
    items: [{ href: "/settings", label: "Settings", icon: Settings }],
  },
];

export function isNavigationItemActive(
  item: NavigationItem,
  pathname: string,
): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function currentNavigationLabel(pathname: string): string {
  for (const group of APP_NAVIGATION) {
    const match = group.items.find((item) =>
      isNavigationItemActive(item, pathname),
    );
    if (match) return match.label;
  }
  return "Workspace";
}
