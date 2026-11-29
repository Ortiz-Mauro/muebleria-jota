import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Home } from './pages/Home';
import { Productos } from './pages/Productos';
import { ProductoDetalle } from './pages/ProductoDetalle';
import { Contacto } from './pages/Contacto';
import { CrearProducto } from './pages/CrearProducto';
import { EditarProducto } from './pages/EditarProducto';
import { NotFound } from './pages/NotFound';
import { Login } from './pages/Login';
import { Registro } from './pages/Registro';
import { Perfil } from './pages/Perfil';
import { MisPedidos } from './pages/MisPedidos';
import { Carrito } from './pages/Carrito';
import './App.css';

export const App = () => {
  return (
    <Router>
      <div className="app-layout">
        <Navbar />

        <main className="main-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/productos" element={<Productos />} />
            <Route path="/productos/:id" element={<ProductoDetalle />} />
            <Route path="/contacto" element={<Contacto />} />
            <Route
              path="/admin/crear-producto"
              element={
                <ProtectedRoute requiredRole="admin">
                  <CrearProducto />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/editar-producto/:id"
              element={
                <ProtectedRoute requiredRole="admin">
                  <EditarProducto />
                </ProtectedRoute>
              }
            />
            <Route path="/carrito" element={<Carrito />} />
            <Route path="/login" element={<Login />} />
            <Route path="/registro" element={<Registro />} />
            <Route
              path="/perfil"
              element={
                <ProtectedRoute>
                  <Perfil />
                </ProtectedRoute>
              }
            />
            <Route
              path="/mis-pedidos"
              element={
                <ProtectedRoute>
                  <MisPedidos />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>

        <Footer />
      </div>
    </Router>
  );
};

export default App;

