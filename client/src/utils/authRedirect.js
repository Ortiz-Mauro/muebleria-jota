/**
 * Resolves a safe internal redirect path from router location state.
 */
export function getRedirectDestination(from) {
  const requestedPath =
    typeof from === 'string'
      ? from
      : from?.pathname
        ? `${from.pathname}${from.search || ''}${from.hash || ''}`
        : '/';

  return requestedPath.startsWith('/') && !requestedPath.startsWith('//')
    ? requestedPath
    : '/';
}
