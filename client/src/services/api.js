// En producción, si VITE_API_URL no está definida en el hosting, se usa el
// backend desplegado en Render. En desarrollo se usa el backend local.
// Mantiene los despliegues actuales operativos si falta configurar la variable.
const API_URL_POR_DEFECTO = import.meta.env.PROD
  ? 'https://muebleria-jota-backend.onrender.com'
  : 'http://localhost:3001';

const API_URL = (import.meta.env.VITE_API_URL || API_URL_POR_DEFECTO).replace(
  /\/$/,
  ''
);

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

async function request(
  path,
  { expectedStatus, skipUnauthorizedHandler = false, ...options } = {}
) {
  let response;
  const headers = new Headers(options.headers || {});
  const token =
    typeof window !== 'undefined' ? window.localStorage.getItem('token') : null;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body !== undefined
          ? { 'Content-Type': 'application/json' }
          : {}),
        ...Object.fromEntries(headers.entries()),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor');
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok || (expectedStatus && response.status !== expectedStatus)) {
    // Only trigger global logout if an active session token became invalid mid-session
    if (
      response.status === 401 &&
      !skipUnauthorizedHandler &&
      token &&
      typeof window !== 'undefined' &&
      window.localStorage.getItem('token') === token
    ) {
      unauthorizedHandler?.();
    }

    const error = new Error(
      data?.error ||
        (expectedStatus
          ? `Respuesta inesperada del servidor (${response.status})`
          : `Error ${response.status}`)
    );
    error.status = response.status;
    throw error;
  }

  return data;
}

function queryString(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== '') {
      search.set(clave, String(valor));
    }
  });
  const texto = search.toString();
  return texto ? `?${texto}` : '';
}

export function getProducts(filtros = {}) {
  return request(`/api/productos${queryString(filtros)}`);
}

export function getProductById(id) {
  return request(`/api/productos/${id}`);
}

export function createProduct(payload) {
  return request('/api/productos', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateProduct(id, payload) {
  return request(`/api/productos/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteProduct(id) {
  return request(`/api/productos/${id}`, {
    method: 'DELETE',
  });
}

export function loginRequest(email, password) {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
    skipUnauthorizedHandler: true,
  });
}

export function registerRequest(nombre, email, password) {
  return request('/api/auth/registro', {
    method: 'POST',
    body: JSON.stringify({ nombre, email, password }),
    skipUnauthorizedHandler: true,
  });
}

export function getProfileRequest() {
  return request('/api/auth/perfil');
}

export function createOrderRequest(order) {
  return request('/api/pedidos', {
    method: 'POST',
    body: JSON.stringify(order),
    expectedStatus: 201,
  });
}

export function getMyOrdersRequest() {
  return request('/api/pedidos/mis-pedidos');
}

