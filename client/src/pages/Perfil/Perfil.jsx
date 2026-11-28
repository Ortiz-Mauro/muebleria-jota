import { useAuth } from '../../context/AuthContext';
import styles from './Perfil.module.css';

export const Perfil = () => {
  const { user } = useAuth();

  return (
    <section className={styles.page}>
      <div className={styles.panel}>
        <h1 className={styles.title}>Mi Perfil</h1>
        <dl className={styles.details}>
          <div>
            <dt>Nombre</dt>
            <dd>{user.nombre}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Rol</dt>
            <dd>{user.rol}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
};
