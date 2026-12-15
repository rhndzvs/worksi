export function getSafeRedirectPath(destination: string | undefined): string {
  if (
    !destination ||
    !destination.startsWith("/") ||
    destination.startsWith("//") ||
    destination.startsWith("/\\")
  ) {
    return "/app";
  }
  const pathname = destination.split(/[?#]/, 1)[0];
  if (pathname === "/login" || pathname === "/register") {
    return "/app";
  }
  return destination;
}
