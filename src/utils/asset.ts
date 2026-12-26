/** Jedyne miejsce budujące ścieżki do plików z public/ (działa pod dowolnym `base`, np. /gateforge/). */
export const asset = (path: string): string =>
  `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`;
