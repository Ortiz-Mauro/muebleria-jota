import { Link } from 'react-router-dom';
import { formatPrice, getProductImageSrc } from '../../utils/productImage';
import { useCart } from '../../context/CartContext';
import styles from './ProductCard.module.css';

export const ProductCard = ({ product }) => {
  const { addToCart } = useCart();
  const name = product.nombre;
  const price = product.precio;
  const description = product.descripcion;
  const image = getProductImageSrc(product);
  const alt = product.alt || name || '';
  const outOfStock = typeof product.stock === 'number' && product.stock <= 0;

  return (
    <article className={styles.card}>
      <Link to={`/productos/${product._id}`} className={styles.link}>
        {image && <img
            className={styles.image}
            src={image}
            alt={alt}
            loading="lazy"
            decoding="async"
          />}
        {name && <h2 className={styles.title}>{name}</h2>}
        {description && <p className={styles.description}>{description}</p>}
        {price != null && <p className={styles.price}>{formatPrice(price)}</p>}
      </Link>
      <button
        className={styles.addButton}
        type="button"
        disabled={outOfStock}
        onClick={() => addToCart(product)}
      >
        {outOfStock ? 'Sin stock' : 'Agregar al carrito'}
      </button>
    </article>
  );
};

