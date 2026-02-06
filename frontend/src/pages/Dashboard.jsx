import { useNavigate, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Package, CheckSquare, MessageSquare } from 'lucide-react';
import api from '../api/axios';

export default function Dashboard() {
    const navigate = useNavigate();
    const role = localStorage.getItem('userRole');
    const [stats, setStats] = useState({
        total_equipos: 0,
        instalaciones_hoy: 0,
        bloqueos: 0,
        loading: true
    });
    // For Technicians: List of their active tasks
    const [myTasks, setMyTasks] = useState([]);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                // If Technician, fetch THEIR tasks specifically for quick view
                if (role === 'Tecnico') {
                    const resTasks = await api.get('/work-orders/');
                    const pending = resTasks.data.filter(t => t.estado === 'Pendiente' || t.estado === 'En Proceso');
                    setMyTasks(pending);
                    setStats(prev => ({ ...prev, loading: false }));
                } else {
                    // Admin/Supervisor Stats
                    const [resInventory, resTasks] = await Promise.all([
                        api.get('/inventory/'),
                        api.get('/work-orders/')
                    ]);

                    const tasks = resTasks.data;
                    const today = new Date().toISOString().split('T')[0];

                    const finishedToday = tasks.filter(t =>
                        t.estado === 'Finalizada' &&
                        t.cerrada_at &&
                        t.cerrada_at.startsWith(today)
                    ).length;

                    const blocked = tasks.filter(t => t.estado === 'Bloqueada').length;

                    setStats({
                        total_equipos: resInventory.data.length,
                        instalaciones_hoy: finishedToday,
                        bloqueos: blocked,
                        loading: false
                    });
                }
            } catch (error) {
                console.error("Error cargando dashboard", error);
                setStats(prev => ({ ...prev, loading: false }));
            }
        };

        fetchStats();
    }, [role]);

    // VIEW FOR TECHNICIAN
    if (role === 'Tecnico') {
        return (
            <div className="min-h-screen bg-slate-50 p-6">
                <div className="max-w-4xl mx-auto">
                    <h1 className="text-2xl font-bold text-slate-800 mb-6">Hola, Técnico</h1>

                    {/* Quick Action Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                            <h2 className="text-lg font-bold text-slate-800 mb-2 flex items-center gap-2">
                                <CheckSquare className="text-blue-600" /> Tareas Asignadas ({myTasks.length})
                            </h2>
                            <p className="text-slate-500 mb-4 text-sm">
                                Tienes {myTasks.length} tareas pendientes de gestión.
                            </p>
                            <Link to="/tasks" className="block w-full bg-blue-600 text-white text-center py-2 rounded-lg hover:bg-blue-700 transition-colors">
                                Ir a Mis Tareas
                            </Link>
                        </div>

                        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                            <h2 className="text-lg font-bold text-slate-800 mb-2 flex items-center gap-2">
                                <MessageSquare className="text-purple-600" /> Centro de Ayuda
                            </h2>
                            <p className="text-slate-500 mb-4 text-sm">
                                ¿Problemas en terreno? Contacta a soporte o reporta incidentes.
                            </p>
                            <Link to="/help" className="block w-full bg-slate-100 text-slate-700 text-center py-2 rounded-lg hover:bg-slate-200 transition-colors">
                                Solicitar Ayuda
                            </Link>
                        </div>
                    </div>

                    {/* Active Tasks Preview List */}
                    {myTasks.length > 0 && (
                        <div>
                            <h3 className="text-lg font-bold text-slate-700 mb-4">Próximas Tareas</h3>
                            <div className="space-y-3">
                                {myTasks.slice(0, 3).map(task => (
                                    <div key={task.id} className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex justify-between items-center">
                                        <div>
                                            <span className="font-bold text-slate-800">Orden #{task.id}</span>
                                            <span className={`ml-2 text-xs px-2 py-0.5 rounded ${task.estado === 'En Proceso' ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                                {task.estado}
                                            </span>
                                            <p className="text-sm text-slate-500 mt-1">
                                                Cliente: {task.cliente?.nombre || `ID: ${task.cliente_id}`}
                                            </p>
                                        </div>
                                        <Link to="/tasks" className="text-sm text-blue-600 hover:underline">Ver</Link>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    // VIEW FOR ADMIN / SUPERVISOR
    return (
        <div className="min-h-screen bg-slate-50">
            {/* Content */}
            <main className="p-6 max-w-7xl mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    {/* KPI Cards */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                        <div className="flex justify-between items-start">
                            <div>
                                <h3 className="text-slate-500 text-sm font-medium">Equipos en Inventario</h3>
                                <p className="text-3xl font-bold text-slate-900 mt-2">
                                    {stats.loading ? '...' : stats.total_equipos}
                                </p>
                            </div>
                            <Link to="/inventory" className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors">
                                <Package size={20} />
                            </Link>
                        </div>
                        <div className="mt-4">
                            <Link to="/inventory" className="text-sm text-blue-600 hover:text-blue-800 font-medium">
                                Gestionar &rarr;
                            </Link>
                        </div>
                    </div>
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                        <div className="flex justify-between items-start">
                            <div>
                                <h3 className="text-slate-500 text-sm font-medium">Instalaciones Hoy</h3>
                                <p className="text-3xl font-bold text-blue-600 mt-2">
                                    {stats.loading ? '...' : stats.instalaciones_hoy}
                                </p>
                            </div>
                            <Link to="/tasks" className="p-2 bg-blue-50 text-purple-600 rounded-lg hover:bg-purple-100 transition-colors">
                                <CheckSquare size={20} />
                            </Link>
                        </div>
                        <div className="mt-4">
                            <Link to="/tasks" className="text-sm text-purple-600 hover:text-purple-800 font-medium">
                                Ver Tareas &rarr;
                            </Link>
                        </div>
                    </div>
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-red-100">
                        <h3 className="text-red-500 text-sm font-medium">Bloqueos / Alertas</h3>
                        <p className="text-3xl font-bold text-red-600 mt-2">
                            {stats.loading ? '...' : stats.bloqueos}
                        </p>
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
                    <div className="max-w-md mx-auto">
                        <h3 className="text-lg font-medium text-slate-900 mb-2">Bienvenido al Sistema SIGIS v2.0</h3>
                        <p className="text-slate-500">
                            Resumen operativo en tiempo real.
                        </p>
                    </div>
                </div>
            </main>
        </div>
    );
}
