import { useState, useEffect } from 'react';
import { ArrowLeft, CheckSquare, Plus, User, Play, Ban, CheckCircle, FileText, X, Search, LayoutGrid, List, Phone, Mail, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function Tasks() {
    const [tasks, setTasks] = useState([]);
    const [installers, setInstallers] = useState([]);
    const [clients, setClients] = useState([]);
    const [equipos, setEquipos] = useState([]); // Equipos en Bodega
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [viewMode, setViewMode] = useState('grid');
    const [searchTerm, setSearchTerm] = useState('');

    // Detail Modal State
    const [selectedTask, setSelectedTask] = useState(null);
    const [actionModal, setActionModal] = useState(null); // 'block', 'finish', 'unblock', 'reassign'
    const [actionData, setActionData] = useState({
        motivo_bloqueo: '',
        descripcion_bloqueo: '',
        reassign_tecnico_id: '',
        firma_cliente_url: 'FirmaDigital_Simulada_Base64', // En prod usar componente Canvas
        evidencia_fotos_urls: [],
        observaciones: '' // Added for V5.1
    });

    const navigate = useNavigate();
    const userRole = localStorage.getItem('userRole'); // 'Admin', 'Supervisor', 'Tecnico' (Case sensitive check needed)

    // New Task Form
    const [formData, setFormData] = useState({
        cliente_id: '',
        tecnico_id: '',
        equipos_ids: []
    });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [resTasks, resInstallers, resClients, resEquipos] = await Promise.all([
                api.get('/work-orders/'),
                api.get('/users/installers'),
                api.get('/clients/'),
                api.get('/inventory/')
            ]);

            setTasks(resTasks.data || []);
            setInstallers(resInstallers.data);
            setClients(resClients.data);
            setEquipos(resEquipos.data.filter(e => e.estado === 'Bodega'));

        } catch (error) {
            console.error("Error loading data", error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateSubmit = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                cliente_id: parseInt(formData.cliente_id),
                tecnico_id: parseInt(formData.tecnico_id),
                equipos_ids: formData.equipos_ids.map(id => parseInt(id))
            };

            await api.post('/work-orders/', payload);
            setShowModal(false);
            setFormData({ cliente_id: '', tecnico_id: '', equipos_ids: [] });
            loadData();
            alert("Orden de Trabajo creada y asignada.");
        } catch (error) {
            alert("Error: " + (error.response?.data?.detail || error.message));
        }
    };

    const handleStatusChange = async (id, newStatus, extraData = {}) => {
        try {
            // Payload base
            const payload = { estado: newStatus, ...extraData };

            // Si finaliza, debe incluir equipos.
            if (newStatus === 'Finalizada') {
                if (selectedTask && selectedTask.equipos) {
                    payload.equipos_instalados_ids = selectedTask.equipos.map(e => e.id);
                }
                if (!payload.firma_cliente_url) payload.firma_cliente_url = "Firma_Default";
            }

            await api.put(`/work-orders/${id}/status`, payload);

            alert(`Estado actualizado.`);
            setActionModal(null);
            setSelectedTask(null); // Cerrar detalle
            loadData(); // Recargar todo
        } catch (error) {
            alert("Error: " + (error.response?.data?.detail || error.message));
        }
    };

    const handleDownloadReport = async (id) => {
        try {
            const response = await api.get(`/reports/work-order/${id}`, { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Acta_OT_${id}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            alert("Error descargando reporte: " + (error.response?.data?.detail || error.message));
        }
    };

    const toggleEquipoSelection = (id) => {
        const current = formData.equipos_ids;
        if (current.includes(id)) {
            setFormData({ ...formData, equipos_ids: current.filter(x => x !== id) });
        } else {
            setFormData({ ...formData, equipos_ids: [...current, id] });
        }
    };

    // Helper para buscar info cliente COMPLETA
    const getClientInfo = (id) => clients.find(c => c.id === id);
    const getClientName = (id) => getClientInfo(id)?.nombre || "Desconocido";
    const getClientAddr = (id) => getClientInfo(id)?.direccion || "";

    // Filters
    const filteredTasks = tasks.filter(t =>
        t.id.toString().includes(searchTerm) ||
        getClientName(t.cliente_id).toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="min-h-screen bg-slate-50 p-6">
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                    <div className="flex items-center gap-4">
                        <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                            <ArrowLeft />
                        </button>
                        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                            <CheckSquare /> Gestión de Tareas (OTs)
                        </h1>
                    </div>

                    <div className="flex flex-wrap gap-2 items-center w-full md:w-auto">
                        {/* Search Bar */}
                        <div className="relative flex-1 md:w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <input
                                type="text"
                                placeholder="Buscar OT #, Cliente..."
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

                        {userRole !== 'Tecnico' && (
                            <button
                                onClick={() => setShowModal(true)}
                                className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                            >
                                <Plus size={20} /> <span className="hidden md:inline">Nueva Tarea</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Lista de Tareas */}
                {loading ? <p>Cargando...</p> : tasks.length === 0 ? <p>No hay tareas activas.</p> : viewMode === 'grid' ? (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {filteredTasks.map(task => (
                            <div
                                key={task.id}
                                onClick={() => setSelectedTask(task)}
                                className="bg-white p-4 rounded-lg shadow border border-slate-200 flex flex-col gap-2 cursor-pointer hover:bg-slate-50 transition-colors"
                            >
                                <div className="flex justify-between items-start">
                                    <h3 className="font-bold text-lg">Orden #{task.id}</h3>
                                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${task.estado === 'Pendiente' ? 'bg-yellow-100 text-yellow-800' :
                                        task.estado === 'En Proceso' ? 'bg-blue-100 text-blue-800' :
                                            task.estado === 'Finalizada' ? 'bg-green-100 text-green-800' :
                                                'bg-red-100 text-red-800'
                                        }`}>
                                        {task.estado}
                                    </span>
                                </div>
                                <div>
                                    <p className="text-slate-600 text-sm font-medium">{getClientName(task.cliente_id)}</p>
                                    <p className="text-slate-400 text-xs truncate">{getClientAddr(task.cliente_id)}</p>
                                </div>
                                <div className="mt-2 pt-2 border-t border-slate-100 flex justify-between items-center text-xs text-slate-500">
                                    <span className="flex items-center gap-1">
                                        <User size={12} /> {installers.find(u => u.id === task.tecnico_id)?.username || "Sin asignar"}
                                    </span>
                                    <span>{new Date(task.created_at).toLocaleDateString()}</span>
                                </div>
                                {task.equipos && task.equipos.length > 0 && (
                                    <div className="text-xs text-purple-600 bg-purple-50 p-1 rounded mt-1">
                                        {task.equipos.length} Equipos Asignados
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Orden</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cliente</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Técnico</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Fecha</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {filteredTasks.map(task => (
                                    <tr
                                        key={task.id}
                                        onClick={() => setSelectedTask(task)}
                                        className="hover:bg-slate-50 cursor-pointer"
                                    >
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">#{task.id}</td>
                                        <td className="px-6 py-4">
                                            <div className="text-sm text-gray-900 font-medium">{getClientName(task.cliente_id)}</div>
                                            <div className="text-xs text-gray-500">{getClientAddr(task.cliente_id)}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                                ${task.estado === 'Pendiente' ? 'bg-yellow-100 text-yellow-800' :
                                                    task.estado === 'En Proceso' ? 'bg-blue-100 text-blue-800' :
                                                        task.estado === 'Finalizada' ? 'bg-green-100 text-green-800' :
                                                            'bg-gray-100 text-gray-800'}`}>
                                                {task.estado}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {installers.find(u => u.id === task.tecnico_id)?.username || "Sin asignar"}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-500">
                                            {new Date(task.created_at).toLocaleDateString()}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Modal Nueva Tarea (Keep Existing Code Logic, omitted for brevity, assume strictly kept) */}
            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
                        <h2 className="text-xl font-bold mb-4">Nueva Orden de Trabajo</h2>
                        <form onSubmit={handleCreateSubmit} className="space-y-4">
                            {/* Cliente */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Cliente</label>
                                <select
                                    value={formData.cliente_id}
                                    onChange={e => setFormData({ ...formData, cliente_id: e.target.value })}
                                    className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                                    required
                                >
                                    <option value="">Seleccione Cliente</option>
                                    {clients.map(c => (
                                        <option key={c.id} value={c.id}>{c.nombre}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Instalador */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Instalador</label>
                                <select
                                    value={formData.tecnico_id}
                                    onChange={e => setFormData({ ...formData, tecnico_id: e.target.value })}
                                    className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                                    required
                                >
                                    <option value="">Seleccione Técnico</option>
                                    {installers.map(i => (
                                        <option key={i.id} value={i.id}>{i.nombre_completo || i.username}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Equipos */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Asignar Equipos (Bodega)</label>
                                <div className="border border-gray-200 rounded-md max-h-40 overflow-y-auto p-2 bg-gray-50">
                                    {equipos.length === 0 ? <p className="text-xs text-gray-500">No hay equipos en bodega.</p> : (
                                        equipos.map(eq => (
                                            <div key={eq.id} className="flex items-center gap-2 mb-1">
                                                <input
                                                    type="checkbox"
                                                    checked={formData.equipos_ids.includes(eq.id)}
                                                    onChange={() => toggleEquipoSelection(eq.id)}
                                                    id={`eq-${eq.id}`}
                                                />
                                                <label htmlFor={`eq-${eq.id}`} className="text-sm cursor-pointer select-none">
                                                    {eq.marca} {eq.modelo} <span className="text-gray-400 text-xs">({eq.numero_serie})</span>
                                                </label>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 mt-6">
                                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg">Cancelar</button>
                                <button type="submit" className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700">Crear OT</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal DETALLE TAREA */}
            {selectedTask && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto relative">
                        <button onClick={() => setSelectedTask(null)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
                            <X size={24} />
                        </button>

                        <div className="mb-6">
                            <h2 className="text-2xl font-bold text-slate-800">Orden de Trabajo #{selectedTask.id}</h2>
                            <span className={`mt-2 inline-block px-3 py-1 rounded-full text-sm font-semibold 
                        ${selectedTask.estado === 'Pendiente' ? 'bg-yellow-100 text-yellow-800' :
                                    selectedTask.estado === 'En Proceso' ? 'bg-blue-100 text-blue-800' :
                                        selectedTask.estado === 'Finalizada' ? 'bg-green-100 text-green-800' :
                                            'bg-red-100 text-red-800'}`}>
                                {selectedTask.estado}
                            </span>
                        </div>

                        {/* Detalle Completo Cliente */}
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 mb-6">
                            <h4 className="text-sm font-bold text-slate-700 uppercase mb-3 flex items-center gap-2">
                                <User size={16} /> Información del Cliente
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                <div>
                                    <p className="text-slate-500">Nombre / Empresa</p>
                                    <p className="font-semibold text-slate-900">{getClientInfo(selectedTask.cliente_id)?.nombre}</p>
                                </div>
                                <div>
                                    <p className="text-slate-500">Dirección</p>
                                    <p className="font-semibold text-slate-900 flex items-start gap-1">
                                        <MapPin size={14} className="mt-0.5" /> {getClientInfo(selectedTask.cliente_id)?.direccion}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-slate-500">Teléfono Contacto</p>
                                    <p className="font-semibold text-slate-900 flex items-center gap-1">
                                        <Phone size={14} /> {getClientInfo(selectedTask.cliente_id)?.telefono || 'No registrado'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-slate-500">Email</p>
                                    <p className="font-semibold text-slate-900 flex items-center gap-1">
                                        <Mail size={14} /> {getClientInfo(selectedTask.cliente_id)?.email || 'No registrado'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                            <div>
                                <h4 className="text-sm font-medium text-gray-500 uppercase">Instalador Asignado</h4>
                                <p className="text-lg font-medium">{installers.find(u => u.id === selectedTask.tecnico_id)?.nombre_completo || "Sin asignar"}</p>
                            </div>
                            <div>
                                <h4 className="text-sm font-medium text-gray-500 uppercase">Fecha Creación</h4>
                                <p className="text-base">{new Date(selectedTask.created_at).toLocaleString()}</p>
                            </div>
                        </div>

                        <div className="mb-8">
                            <h4 className="text-sm font-medium text-gray-500 uppercase mb-2">Equipos Asignados (Instalación)</h4>
                            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                                {selectedTask.equipos && selectedTask.equipos.length > 0 ? (
                                    <ul className="space-y-2">
                                        {selectedTask.equipos.map(eq => (
                                            <li key={eq.id} className="flex justify-between items-center text-sm">
                                                <span>{eq.marca} <strong>{eq.modelo}</strong></span>
                                                <div className="flex items-center gap-2">
                                                    <span className={`text-[10px] px-1 rounded ${eq.estado === 'Instalado' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{eq.estado}</span>
                                                    <span className="font-mono bg-white px-2 py-1 rounded border border-slate-200">{eq.numero_serie}</span>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                ) : <p className="text-sm text-gray-500 italic">No hay equipos asignados a esta orden, técnico debe retirar en bodega.</p>}
                            </div>
                        </div>

                        {/* Notas Cierre (Solo si finalizada) */}
                        {selectedTask.estado === 'Finalizada' && selectedTask.observaciones && (
                            <div className="mb-8 bg-yellow-50 p-4 rounded border border-yellow-200">
                                <h4 className="text-sm font-bold text-yellow-800 uppercase mb-1">Notas del Técnico</h4>
                                <p className="text-sm text-slate-700 whitespace-pre-wrap">{selectedTask.observaciones}</p>
                            </div>
                        )}

                        {/* BOTONES DE ACCION */}
                        <div className="flex flex-wrap gap-3 border-t border-gray-100 pt-6">
                            {selectedTask.estado === 'Pendiente' && (
                                <button
                                    onClick={() => handleStatusChange(selectedTask.id, 'En Proceso')}
                                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg flex justify-center items-center gap-2 font-medium"
                                >
                                    <Play size={20} /> Iniciar Tarea
                                </button>
                            )}

                            {selectedTask.estado === 'En Proceso' && (
                                <>
                                    <button
                                        onClick={() => setActionModal('block')}
                                        className="flex-1 bg-red-100 hover:bg-red-200 text-red-700 py-3 rounded-lg flex justify-center items-center gap-2 font-medium"
                                    >
                                        <Ban size={20} /> Bloquear
                                    </button>
                                    <button
                                        onClick={() => setActionModal('finish')}
                                        className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg flex justify-center items-center gap-2 font-medium"
                                    >
                                        <CheckCircle size={20} /> Finalizar
                                    </button>
                                </>
                            )}

                            {selectedTask.estado === 'Bloqueada' && (userRole === 'Supervisor' || userRole === 'Admin') && (
                                <button
                                    onClick={() => handleStatusChange(selectedTask.id, 'Pendiente')}
                                    className="flex-1 bg-yellow-100 hover:bg-yellow-200 text-yellow-800 py-3 rounded-lg flex justify-center items-center gap-2 font-medium"
                                >
                                    <Play size={20} /> Desbloquear / Reiniciar
                                </button>
                            )}

                            {/* Enable PDF Download for Everyone now (Permissions checked in backend) */}
                            {selectedTask.estado === 'Finalizada' && (
                                <button
                                    onClick={() => handleDownloadReport(selectedTask.id)}
                                    className="w-full bg-slate-800 hover:bg-slate-900 text-white py-3 rounded-lg flex justify-center items-center gap-2 font-medium"
                                >
                                    <FileText size={20} /> Descargar Acta de Instalación (PDF)
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Modal ACCION (Bloqueo / Finalizar) */}
            {actionModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[60]">
                    <div className="bg-white rounded-lg max-w-md w-full p-6">
                        <h3 className="text-lg font-bold mb-4">
                            {actionModal === 'block' ? 'Bloquear Tarea' : 'Finalizar Instalación'}
                        </h3>

                        {actionModal === 'block' ? (
                            <div className="space-y-4">
                                <select
                                    className="w-full border p-2 rounded"
                                    onChange={e => setActionData({ ...actionData, motivo_bloqueo: e.target.value })}
                                >
                                    <option value="">Seleccione Motivo</option>
                                    <option value="Cliente ausente">Cliente ausente</option>
                                    <option value="Problema tecnico">Problema técnico</option>
                                    <option value="Falta material">Falta material</option>
                                </select>
                                <textarea
                                    className="w-full border p-2 rounded h-24"
                                    placeholder="Descripción del problema..."
                                    onChange={e => setActionData({ ...actionData, descripcion_bloqueo: e.target.value })}
                                />
                                <button
                                    onClick={() => handleStatusChange(selectedTask.id, 'Bloqueada', {
                                        motivo_bloqueo: actionData.motivo_bloqueo,
                                        descripcion_bloqueo: actionData.descripcion_bloqueo
                                    })}
                                    className="w-full bg-red-600 text-white py-2 rounded"
                                >
                                    Confirmar Bloqueo
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <p className="text-sm text-gray-600">
                                    Al finalizar, los equipos asignados pasarán a estado "Instalado".
                                </p>
                                {/* Observation Field */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Notas / Observaciones</label>
                                    <textarea
                                        className="w-full border p-2 rounded h-20 text-sm"
                                        placeholder="Ej: Instalación exitosa, señal -20dBm..."
                                        onChange={e => setActionData({ ...actionData, observaciones: e.target.value })}
                                    />
                                </div>

                                <div className="bg-gray-100 p-4 rounded text-center text-gray-500 border border-dashed border-gray-300">
                                    [Aquí iría el Pad de Firma Digital]
                                    <br />
                                    <span className="text-xs">(Simulado para Demo)</span>
                                </div>
                                <button
                                    onClick={() => handleStatusChange(selectedTask.id, 'Finalizada', {
                                        firma_cliente_url: "Firma_Simulada_Base64",
                                        observaciones: actionData.observaciones
                                    })}
                                    className="w-full bg-green-600 text-white py-2 rounded"
                                >
                                    Confirmar Finalización
                                </button>
                            </div>
                        )}
                        <button onClick={() => setActionModal(null)} className="mt-2 w-full text-gray-500 text-sm">Cancelar</button>
                    </div>
                </div>
            )}

        </div>
    );
}
