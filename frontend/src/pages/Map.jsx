import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, User } from 'lucide-react';
import api from '../api/axios';
import L from 'leaflet';

// Fix icons using CDN to avoid bundler issues
const icon = L.icon({
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
});


export default function MapView() {
    const [tasks, setTasks] = useState([]);
    const [installers, setInstallers] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filters State
    const [filters, setFilters] = useState({
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        status: {
            'Pendiente': true,
            'En Proceso': true,
            'Finalizada': false,
            'Bloqueada': true
        }
    });

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [resTasks, resInstallers] = await Promise.all([
                    api.get('/work-orders/'),
                    api.get('/users/installers')
                ]);
                setTasks(resTasks.data);
                setInstallers(resInstallers.data);
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const handleStatusChange = (status) => {
        setFilters(prev => ({
            ...prev,
            status: { ...prev.status, [status]: !prev.status[status] }
        }));
    };

    // Use client coordinates if available, otherwise fallback.
    const getTaskPosition = (task) => {
        if (task.cliente && task.cliente.latitud && task.cliente.longitud) {
            return [task.cliente.latitud, task.cliente.longitud];
        }
        return [-33.4489 + (Math.random() - 0.5) * 0.1, -70.6693 + (Math.random() - 0.5) * 0.1];
    };

    // Filter Logic
    const filteredTasks = tasks.filter(task => {
        // Status Filter
        // Values in DB might be uppercase or title case. Adjust if needed. 
        // Assuming schemas.py Enums: 'Pendiente', 'En Proceso', 'Finalizada', 'Bloqueada'.
        if (!filters.status[task.estado]) return false;

        // Date Filter (using created_at for now)
        const taskDate = task.created_at.split('T')[0];
        if (taskDate < filters.startDate || taskDate > filters.endDate) return false;

        return true;
    });


    const center = [-33.4489, -70.6693];

    return (
        <div className="flex flex-col h-[calc(100vh-64px)] p-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                    <MapPin /> Mapa de Operaciones
                </h1>

                {/* Visual Filters Control */}
                <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-200 flex flex-wrap gap-4 items-center text-sm">
                    <div className="flex items-center gap-2 border-r pr-4">
                        <span className="font-semibold text-slate-600">Fecha:</span>
                        <input
                            type="date"
                            value={filters.startDate}
                            onChange={e => setFilters({ ...filters, startDate: e.target.value })}
                            className="border rounded p-1"
                        />
                        <span>a</span>
                        <input
                            type="date"
                            value={filters.endDate}
                            onChange={e => setFilters({ ...filters, endDate: e.target.value })}
                            className="border rounded p-1"
                        />
                    </div>

                    <div className="flex items-center gap-3">
                        <span className="font-semibold text-slate-600">Estado:</span>
                        {Object.keys(filters.status).map(status => (
                            <label key={status} className="flex items-center gap-1 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={filters.status[status]}
                                    onChange={() => handleStatusChange(status)}
                                    className="rounded text-blue-600 focus:ring-blue-500"
                                />
                                <span className={`px-2 py-0.5 rounded text-xs font-medium 
                                    ${status === 'Pendiente' ? 'bg-yellow-100 text-yellow-800' :
                                        status === 'Finalizada' ? 'bg-green-100 text-green-800' :
                                            status === 'Bloqueada' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'}`}>
                                    {status}
                                </span>
                            </label>
                        ))}
                    </div>
                    <div className="ml-auto text-xs font-bold text-slate-500">
                        {filteredTasks.length} Tareas Visibles
                    </div>
                </div>
            </div>

            <div className="flex-1 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden relative min-h-[500px]">
                {loading ? <p className="p-4">Cargando mapa...</p> : (
                    <MapContainer center={center} zoom={12} style={{ height: '100%', width: '100%' }}>
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />

                        {filteredTasks.map((task) => (
                            <Marker
                                key={task.id}
                                position={getTaskPosition(task)}
                                icon={icon}
                            >
                                <Popup>
                                    <strong>Orden #{task.id}</strong> <br />
                                    Cliente: {task.cliente?.nombre || 'Unknown'} <br />
                                    Dirección: {task.cliente?.direccion} <br />
                                    Estado: {task.estado} <br />
                                    Tecnico: {installers.find(i => i.id === task.tecnico_id)?.username || 'N/A'}
                                </Popup>
                            </Marker>
                        ))}
                    </MapContainer>
                )}
                <div className="absolute bottom-4 right-4 bg-white p-4 rounded shadow-lg z-[1000] text-sm hidden md:block">
                    <p className="font-bold mb-2">Leyenda</p>
                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-blue-500"></div> Marcador: Ubicación Tarea</div>
                </div>
            </div>
        </div>
    );
}
