export function customerDestination(value) {
  return value === "/checkout" || value === "/checkout?mode=buy-now" ? value : "/account";
}

export function customerAuthHref(path, returnTo) {
  const target = customerDestination(returnTo);
  return target === "/account" ? path : `${path}?returnTo=${encodeURIComponent(target)}`;
}
