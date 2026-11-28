import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { createOrderRequest } from '../../services/api';
import { formatPrice } from '../../utils/productImage';
import styles from './Carrito.module.css';

export const Carrito = () => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const {
    items,
    totalItems,
    totalPrice,
    removeFromCart,
    updateQuantity,
    clearCart,
  } = useCart();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleCheckout = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/carrito' } });
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await createOrderRequest({
        items: items.map((item) => ({
          producto: item._id,
          nombre: item.nombre,
          precio: Number(item.precio),
          cantidad: item.cantidad,
        })),
        total: totalPrice,
      });
      clearCart();
      navigate('/mis-pedidos', {
        replace: true,
        state: { mensaje: '¡Compra finalizada! Tu pedido fue creado correctamente.' },
      });
    } catch (requestError) {
      setError(requestError.message || 'No se pudo finalizar la compra.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={styles.page}>
      <h1 className={styles.title}>Carrito de Compras</h1>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {items.length === 0 ? (
        <div className={styles.empty}>
          <p>Tu carrito está vacío.</p>
          <Link className={styles.continueLink} to="/productos">Volver al catálogo</Link>
        </div>
      ) : (
        <>
          <div className={styles.items}>
            {items.map((item) => (
              <article className={styles.item} key={item._id}>
                <div className={styles.itemInfo}>
                  <h2>{item.nombre}</h2>
                  <p>{formatPrice(item.precio)} por unidad</p>
                </div>
                <div className={styles.controls}>
                  <label htmlFor={`quantity-${item._id}`}>Cantidad</label>
                  <input
                    id={`quantity-${item._id}`}
                    type="number"
                    min="1"
                    step="1"
                    value={item.cantidad}
                    onChange={(event) => {
                      const quantity = Number(event.target.value);
                      if (Number.isInteger(quantity) && quantity > 0) {
                        updateQuantity(item._id, quantity);
                      }
                    }}
                  />
                  <button
                    className={styles.removeButton}
                    type="button"
                    onClick={() => removeFromCart(item._id)}
                  >
                    Quitar
                  </button>
                </div>
                <p className={styles.lineTotal}>
                  {formatPrice(Number(item.precio) * item.cantidad)}
                </p>
              </article>
            ))}
          </div>

          <div className={styles.summary}>
            <p>{totalItems} producto(s)</p>
            <p className={styles.total}>Total: {formatPrice(totalPrice)}</p>
            <button
              className={styles.checkoutButton}
              type="button"
              onClick={handleCheckout}
              disabled={submitting || authLoading}
            >
              {authLoading
                ? 'Verificando sesión...'
                : submitting
                  ? 'Procesando compra...'
                  : 'Finalizar Compra'}
            </button>
          </div>
        </>
      )}
    </section>
  );
};