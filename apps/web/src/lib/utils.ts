export type ClassValue = string | false | null | undefined;

/**
 * Joins class names while ignoring falsy values.
 * Components keep their base classes first so callers can add utility overrides.
 */
export function cn(...classes: ClassValue[]): string {
  return classes.filter(Boolean).join(" ");
}
