const imagenesLocales = import.meta.glob('../assets/images/*', {
  eager: true,
  import: 'default',
});

const FALLBACK_IMAGE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="#efe8df"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#8c3d2c" font-family="sans-serif" font-size="24">Sin imagen</text></svg>'
)}`;

export function getProductImageSrc(producto) {
  const trimmed = (producto?.imagenUrl || '').trim();

  if (!trimmed) {
    return FALLBACK_IMAGE;
  }

  if (
    /^https?:\/\//i.test(trimmed) ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }

  const archivo = trimmed.replace(/^.*[\\/]/, '');
  const entrada = Object.entries(imagenesLocales).find(([ruta]) =>
    ruta.endsWith(`/${archivo}`)
  );

  return entrada ? entrada[1] : `/${trimmed.replace(/^\.\//, '')}`;
}

export function formatPrice(precio) {
  if (!Number.isFinite(Number(precio))) {
    return precio;
  }

  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(Number(precio));
}
