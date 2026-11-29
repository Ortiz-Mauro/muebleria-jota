import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getRedirectDestination } from '../../utils/authRedirect';
import styles from '../Auth.module.css';

export const Registro = () => {
  const { isAuthenticated, register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const destination = getRedirectDestination(location.state?.from);

  if (isAuthenticated) {
    return <Navigate to={destination} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!nombre.trim()) {
      setError('Ingresa tu nombre.');
      return;
    }
    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }

    setSubmitting(true);
    try {
      await register(nombre.trim(), email.trim(), password);
      navigate(destination, { replace: true });
    } catch (requestError) {
      setError(requestError.message || 'No se pudo completar el registro.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={styles.page}>
      <div className={styles.panel}>
        <h1 className={styles.title}>Crear Cuenta</h1>
        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.label} htmlFor="register-name">Nombre</label>
          <input
            className={styles.input}
            id="register-name"
            type="text"
            autoComplete="name"
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
            required
          />

          <label className={styles.label} htmlFor="register-email">Email</label>
          <input
            className={styles.input}
            id="register-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label className={styles.label} htmlFor="register-password">Contraseña</label>
          <input
            className={styles.input}
            id="register-password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          {error && <p className={styles.error} role="alert">{error}</p>}
          <button className={styles.button} type="submit" disabled={submitting}>
            {submitting ? 'Creando cuenta...' : 'Registrarse'}
          </button>
        </form>
        <p className={styles.helper}>
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" state={location.state}>
            Iniciar Sesión
          </Link>
        </p>
      </div>
    </section>
  );
};