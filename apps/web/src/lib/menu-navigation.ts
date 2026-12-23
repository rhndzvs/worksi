import type { KeyboardEvent } from "react";

const MENU_ITEM_SELECTOR =
  'a[role="menuitem"], button[role="menuitem"]:not(:disabled)';

export function getMenuItems(menu: HTMLElement | null): HTMLElement[] {
  if (!menu) return [];
  return Array.from(menu.querySelectorAll<HTMLElement>(MENU_ITEM_SELECTOR));
}

/** Moves focus between menu items with the arrow, Home, and End keys. */
export function handleMenuNavigation(
  event: KeyboardEvent,
  menu: HTMLElement | null,
) {
  if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
  const items = getMenuItems(menu);
  if (items.length === 0) return;
  event.preventDefault();
  const currentIndex = items.indexOf(document.activeElement as HTMLElement);
  let nextIndex = 0;
  if (event.key === "End") {
    nextIndex = items.length - 1;
  } else if (event.key === "ArrowDown") {
    nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % items.length;
  } else if (event.key === "ArrowUp") {
    nextIndex = currentIndex <= 0 ? items.length - 1 : currentIndex - 1;
  }
  items[nextIndex]?.focus();
}
