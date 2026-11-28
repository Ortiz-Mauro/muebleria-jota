import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getMyOrdersRequest } from '../../services/api';
import { formatPrice } from '../../utils/productImage';
import styles from './MisPedidos.module.css';

export const MisPedidos = () => {
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadOrders = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await getMyOrdersRequest();
        if (active) setOrders(Array.isArray(data) ? data : []);
      } catch (requestError) {
        if (active) setError(requestError.message || 'No se pudieron cargar tus pedidos.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadOrders();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className={styles.page}>
      <h1 className={styles.title}>Mis Pedidos</h1>
      {location.state?.mensaje && (
        <p className={styles.success} role="status">{location.state.mensaje}</p>
      )}
      {loading && <p className={styles.status} role="status">Cargando pedidos...</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {!loading && !error && orders.length === 0 && (
        <p className={styles.status}>Todavía no tienes pedidos.</p>
      )}
      {!loading && !error && orders.map((order) => (
        <article className={styles.order} key={order._id}>
          <div className={styles.orderHeader}>
            <p>
              Fecha:{' '}
              {new Date(order.createdAt).toLocaleDateString('es-AR')}
            </p>
            <p>Estado: <strong>{order.estado}</strong></p>
          </div>
          <ul className={styles.items}>
            {(order.items || []).map((item, index) => (
              <li key={`${item.producto}-${index}`}>
                <span>{item.nombre} × {item.cantidad}</span>
                <span>{formatPrice(Number(item.precio) * Number(item.cantidad))}</span>
              </li>
            ))}
          </ul>
          <p className={styles.total}>Total: {formatPrice(order.total)}</p>
        </article>
      ))}
    </section>
  );
};