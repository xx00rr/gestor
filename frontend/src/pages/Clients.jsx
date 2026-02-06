import { useState, useEffect, useRef } from 'react';
import { Briefcase, Plus, MapPin, LayoutGrid, List, Search, Upload, Trash2, Download } from 'lucide-react';
import api from '../api/axios';

export default function Clients() {
    const [clients, setClients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [viewMode, setViewMode] = useState('grid');
    const [searchTerm, setSearchTerm] = useState('');
    const fileInputRef = useRef(null);

    const [formData, setFormData] = useState({
        nombre: '',
        direccion: '',
        telefono: '',
        email: '',
        latitud: null,
        longitud: null
    });

    useEffect(() => {
        loadClients();
    }, []);

    const loadClients = async () => {
        try {
            const res = await api.get('/clients/');
            setClients(res.data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async () => {
        try {
            await api.post('/clients/', formData);
            setShowModal(false);
            setFormData({ nombre: '', direccion: '', telefono: '', email: '', latitud: null, longitud: null });
            loadClients();
            alert("Cliente creado correctamente.");
        } catch (error) {
            alert("Error: " + (error.response?.data?.detail || error.message));
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("¿Seguro que deseas eliminar este cliente?")) return;
        try {
            await api.delete(`/clients/${id}`);
            loadClients();
        } catch (error) {
            alert("Error eliminando: " + (error.response?.data?.detail || error.message));
        }
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);

        try {
            setLoading(true);
            const res = await api.post('/clients/upload-csv', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            alert(res.data.message);
            setShowUploadModal(false);
            loadClients();
        } catch (error) {
            alert("Error subiendo CSV: " + (error.response?.data?.detail || error.message));
        } finally {
            setLoading(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    const handleVerifyAddress = async () => {
        if (!formData.direccion) return;
        try {
            const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(formData.direccion)}`);
            const data = await res.json();
            if (data && data.length > 0) {
                setFormData({
                    ...formData,
                    latitud: parseFloat(data[0].lat),
                    longitud: parseFloat(data[0].lon)
                });
                alert(`Ubicación encontrada: ${data[0].lat}, ${data[0].lon}`);
            } else {
                alert("No se encontraron coordenadas para esta dirección.");
            }
        } catch (e) {
            console.error(e);
            alert("Error verificando dirección.");
        }
    };

    // Filters
    const filteredClients = clients.filter(c =>
        c.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.direccion.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="p-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                    <Briefcase /> Clientes
                </h1>

                <div className="flex flex-wrap gap-2 items-center w-full md:w-auto">
                    {/* Search Bar */}
                    <div className="relative flex-1 md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                            type="text"
                            placeholder="Buscar cliente..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                    </div>

                    {/* View Toggle */}
                    <div className="bg-white p-1 rounded-lg border border-slate-200 flex">
                        <button
                            onClick={() => setViewMode('grid')}
                            className={`p-2 rounded ${viewMode === 'grid' ? 'bg-slate-100 text-slate-900' : 'text-slate-400'}`}
                            title="Vista Cuadrícula"
                        >
                            <LayoutGrid size={20} />
                        </button>
                        <button
                            onClick={() => setViewMode('table')}
                            className={`p-2 rounded ${viewMode === 'table' ? 'bg-slate-100 text-slate-900' : 'text-slate-400'}`}
                            title="Vista Tabla"
                        >
                            <List size={20} />
                        </button>
                    </div>

                    {/* Actions */}
                    <button
                        onClick={() => setShowUploadModal(true)}
                        className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                        title="Importar CSV"
                    >
                        <Upload size={20} /> <span className="hidden md:inline">Importar</span>
                    </button>
                    <button
                        onClick={() => setShowModal(true)}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                    >
                        <Plus size={20} /> <span className="hidden md:inline">Nuevo</span>
                    </button>
                </div>
            </div>

            {loading ? <p>Cargando...</p> : viewMode === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredClients.map(client => (
                        <div key={client.id} className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 relative group">
                            <button
                                onClick={() => handleDelete(client.id)}
                                className="absolute top-4 right-4 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                title="Eliminar Cliente"
                            >
                                <Trash2 size={18} />
                            </button>
                            <h3 className="text-lg font-bold text-slate-900 pr-8">{client.nombre}</h3>
                            <div className="mt-4 space-y-2 text-sm text-slate-600">
                                <div className="flex items-start gap-2">
                                    <MapPin size={16} className="mt-1 text-slate-400" />
                                    <p>{client.direccion}</p>
                                </div>
                                <p>📞 {client.telefono || 'Sin teléfono'}</p>
                                <p>✉️ {client.email || 'Sin email'}</p>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cliente</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Dirección</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contacto</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {filteredClients.map(client => (
                                <tr key={client.id} className="hover:bg-slate-50">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">{client.nombre}</td>
                                    <td className="px-6 py-4 text-sm text-gray-500">{client.direccion}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        <div>{client.telefono}</div>
                                        <div className="text-xs text-slate-400">{client.email}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <button onClick={() => handleDelete(client.id)} className="text-red-600 hover:text-red-900">
                                            <Trash2 size={18} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Modal Crear */}
            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg max-w-md w-full p-6">
                        <h2 className="text-xl font-bold mb-4">Registrar Cliente</h2>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Nombre Empresa / Cliente</label>
                                <input
                                    type="text"
                                    value={formData.nombre}
                                    onChange={e => setFormData({ ...formData, nombre: e.target.value })}
                                    className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Dirección</label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={formData.direccion}
                                        onChange={e => setFormData({ ...formData, direccion: e.target.value })}
                                        className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                                    />
                                    <button onClick={handleVerifyAddress} className="mt-1 bg-slate-200 px-3 rounded-md text-sm font-medium hover:bg-slate-300">Verificar</button>
                                </div>
                                {formData.latitud && <p className="text-xs text-green-600 mt-1">Coordenadas: {formData.latitud}, {formData.longitud}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Teléfono</label>
                                <input
                                    type="text"
                                    value={formData.telefono}
                                    onChange={e => setFormData({ ...formData, telefono: e.target.value })}
                                    className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Email</label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                                    className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                                />
                            </div>
                            <div className="flex justify-end gap-2 mt-6">
                                <button onClick={() => setShowModal(false)} className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg">Cancelar</button>
                                <button onClick={handleCreate} className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-900">Guardar</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Upload CSV */}
            {showUploadModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg max-w-md w-full p-6">
                        <h2 className="text-xl font-bold mb-4">Importar Clientes (CSV)</h2>
                        <div className="space-y-4">
                            <p className="text-sm text-slate-600">
                                Sube un archivo CSV con el siguiente formato (sin cabeceras o con ellas, el sistema salta la primera línea):
                            </p>
                            <div className="bg-slate-100 p-3 rounded text-xs font-mono">
                                Nombre, Direccion, Telefono, Email, Latitud, Longitud
                            </div>
                            <a
                                href="data:text/csv;charset=utf-8,Nombre,Direccion,Telefono,Email,Latitud,Longitud%0ACliente Ejemplo,Av. Libertador 1234,+56912345678,ejemplo@mail.com,-33.456,-70.654"
                                download="plantilla_clientes.csv"
                                className="text-blue-600 text-sm hover:underline flex items-center gap-1"
                            >
                                <Download size={14} /> Descargar Plantilla Ejemplo
                            </a>

                            <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:bg-slate-50 cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                                <Upload className="mx-auto text-slate-400 mb-2" />
                                <span className="text-slate-500 text-sm">Click para seleccionar archivo</span>
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    className="hidden"
                                    accept=".csv"
                                    onChange={handleFileUpload}
                                />
                            </div>

                            <div className="flex justify-end gap-2 mt-6">
                                <button onClick={() => setShowUploadModal(false)} className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg">Cancelar</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
