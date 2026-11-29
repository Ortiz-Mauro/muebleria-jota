import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { createOrderRequest } from '../../services/api';
import { formatPrice } from '../../utils/productImage';
import styles from './Carrito.module.css';

const CartItemRow = ({ item, onUpdateQuantity, onRemove }) => {
  const [draft, setDraft] = useState(String(item.cantidad));
  const maxStock =
    typeof item.stock === 'number' && item.stock > 0
      ? Math.floor(item.stock)
      : null;

  useEffect(() => {
    setDraft(String(item.cantidad));
  }, [item.cantidad]);

  const commitQuantity = () => {
    const parsed = Number.parseInt(draft, 10);
    if (!Number.isFinite(parsed) || parsed < 1) {
      onUpdateQuantity(item._id, 1);
      setDraft('1');
      return;
    }
    const clamped = maxStock ? Math.min(parsed, maxStock) : parsed;
    onUpdateQuantity(item._id, clamped);
    setDraft(String(clamped));
  };

  const handleChange = (event) => {
    const raw = event.target.value;
    if (raw === '') {
      setDraft('');
      return;
    }
    if (!/^\d+$/.test(raw)) return;

    setDraft(raw);
    const parsed = Number.parseInt(raw, 10);
    if (parsed >= 1) {
      const clamped = maxStock ? Math.min(parsed, maxStock) : parsed;
      onUpdateQuantity(item._id, clamped);
      if (clamped !== parsed) {
        setDraft(String(clamped));
      }
    }
  };

  return (
    <article className={styles.item}>
      <div className={styles.itemInfo}>
        <h2>{item.nombre}</h2>
        <p>{formatPrice(item.precio)} por unidad</p>
      </div>
      <div className={styles.controls}>
        <label htmlFor={`quantity-${item._id}`}>Cantidad</label>
        <div className={styles.stepper}>
          <button
            className={styles.stepButton}
            type="button"
            aria-label={`Disminuir cantidad de ${item.nombre}`}
            disabled={item.cantidad <= 1}
            onClick={() => onUpdateQuantity(item._id, item.cantidad - 1)}
          >
            -
          </button>
          <input
            id={`quantity-${item._id}`}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={draft}
            onChange={handleChange}
            onBlur={commitQuantity}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                commitQuantity();
              }
            }}
          />
          <button
            className={styles.stepButton}
            type="button"
            aria-label={`Aumentar cantidad de ${item.nombre}`}
            disabled={maxStock !== null && item.cantidad >= maxStock}
            onClick={() => onUpdateQuantity(item._id, item.cantidad + 1)}
          >
            +
          </button>
        </div>
        <button
          className={styles.removeButton}
          type="button"
          onClick={() => onRemove(item._id)}
        >
          Quitar
        </button>
      </div>
      <p className={styles.lineTotal}>
        {formatPrice(Number(item.precio) * item.cantidad)}
      </p>
    </article>
  );
};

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
          cantidad: item.cantidad,
        })),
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
              <CartItemRow
                key={item._id}
                item={item}
                onUpdateQuantity={updateQuantity}
                onRemove={removeFromCart}
              />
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