import axios from 'axios';

// Crear instancia de axios
const api = axios.create({
    baseURL: '/api/v1', // Nginx proxy redirige esto a backend:8000/api/v1
    headers: {
        'Content-Type': 'application/json',
    },
});

// Interceptor para agregar Token a cada petición
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers['Authorization'] = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Interceptor para manejar errores (ej: 401 Token expirado)
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            // Si el token falló, cerrar sesión y redirigir
            localStorage.removeItem('token');
            localStorage.removeItem('userRole');
            window.location.href = '/';
        }
        return Promise.reject(error);
    }
);

export default api;
