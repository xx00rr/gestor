import { useState, useEffect } from 'react';
import { Users, Plus, Edit2, Trash2, X, Check } from 'lucide-react';
import api from '../api/axios';

export default function UserManagement() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [currentUserId, setCurrentUserId] = useState(null);

    const [formData, setFormData] = useState({
        username: '',
        password: '',
        nombre_completo: '',
        rol: 'Tecnico',
        activo: true
    });

    useEffect(() => {
        loadUsers();
    }, []);

    const loadUsers = async () => {
        try {
            const res = await api.get('/users/');
            setUsers(res.data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setFormData({ username: '', password: '', nombre_completo: '', rol: 'Tecnico', activo: true });
        setIsEditMode(false);
        setCurrentUserId(null);
        setShowModal(false);
    };

    const handleCreateClick = () => {
        resetForm();
        setShowModal(true);
    };

    const handleEditClick = (user) => {
        setFormData({
            username: user.username,
            password: '', // Can't edit password directly here simply for security in this demo, or allow blank to keep
            nombre_completo: user.nombre_completo || '',
            rol: user.rol,
            activo: user.activo
        });
        setCurrentUserId(user.id);
        setIsEditMode(true);
        setShowModal(true);
    };

    const handleDeleteClick = async (id) => {
        if (!window.confirm("¿Seguro que deseas eliminar este usuario?")) return;
        try {
            await api.delete(`/users/${id}`);
            loadUsers();
        } catch (error) {
            alert("Error eliminando: " + (error.response?.data?.detail || error.message));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (isEditMode) {
                // Update
                const payload = {
                    nombre_completo: formData.nombre_completo,
                    rol: formData.rol,
                    activo: formData.activo
                };
                // Pass password only if logic supported, typically separate endpoint. skipping for now.
                await api.put(`/users/${currentUserId}`, payload);
                alert("Usuario actualizado.");
            } else {
                // Create
                await api.post('/users/', formData);
                alert("Usuario creado exitosamente.");
            }
            resetForm();
            loadUsers();
        } catch (error) {
            alert("Error: " + (error.response?.data?.detail || error.message));
        }
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                    <Users /> Gestión de Usuarios
                </h1>
                <button
                    onClick={handleCreateClick}
                    className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                >
                    <Plus size={20} /> Crear Usuario
                </button>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Usuario</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nombre</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rol</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {loading ? <tr><td colSpan="5" className="p-4 text-center">Cargando...</td></tr> : users.map(user => (
                            <tr key={user.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{user.username}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.nombre_completo || '-'}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                      ${user.rol === 'Admin' ? 'bg-purple-100 text-purple-800' :
                                            user.rol === 'Supervisor' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                                        {user.rol}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    {user.activo ? <span className="text-green-600 bg-green-50 px-2 py-1 rounded-full text-xs">Activo</span> : <span className="text-red-500 bg-red-50 px-2 py-1 rounded-full text-xs">Inactivo</span>}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                    <button onClick={() => handleEditClick(user)} className="text-blue-600 hover:text-blue-900 mr-4">
                                        <Edit2 size={18} />
                                    </button>
                                    <button onClick={() => handleDeleteClick(user.id)} className="text-red-600 hover:text-red-900">
                                        <Trash2 size={18} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg max-w-md w-full p-6">
                        <h2 className="text-xl font-bold mb-4">{isEditMode ? 'Editar Usuario' : 'Crear Usuario'}</h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {!isEditMode && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Username</label>
                                    <input
                                        type="text"
                                        value={formData.username}
                                        onChange={e => setFormData({ ...formData, username: e.target.value })}
                                        className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                                        required
                                    />
                                </div>
                            )}

                            {!isEditMode && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Contraseña</label>
                                    <input
                                        type="password"
                                        value={formData.password}
                                        onChange={e => setFormData({ ...formData, password: e.target.value })}
                                        className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                                        required={!isEditMode}
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-medium text-gray-700">Nombre Completo</label>
                                <input
                                    type="text"
                                    value={formData.nombre_completo}
                                    onChange={e => setFormData({ ...formData, nombre_completo: e.target.value })}
                                    className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Rol</label>
                                <select
                                    value={formData.rol}
                                    onChange={e => setFormData({ ...formData, rol: e.target.value })}
                                    className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                                >
                                    <option value="Tecnico">Técnico (Instalador)</option>
                                    <option value="Supervisor">Supervisor</option>
                                    <option value="Admin">Administrador</option>
                                </select>
                            </div>

                            {isEditMode && (
                                <div className="flex items-center gap-2 mt-2">
                                    <input
                                        type="checkbox"
                                        id="activeCheck"
                                        checked={formData.activo}
                                        onChange={e => setFormData({ ...formData, activo: e.target.checked })}
                                        className="h-4 w-4 text-blue-600 rounded"
                                    />
                                    <label htmlFor="activeCheck" className="text-sm text-gray-700">Usuario Activo</label>
                                </div>
                            )}

                            <div className="flex justify-end gap-2 mt-6">
                                <button type="button" onClick={resetForm} className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg">Cancelar</button>
                                <button type="submit" className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-900">
                                    {isEditMode ? 'Guardar Cambios' : 'Crear Usuario'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
