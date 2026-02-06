import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Home, Package, CheckSquare, Users, FileText, Briefcase, LogOut, MapPin, HelpCircle, MessageSquare } from 'lucide-react';


export default function Layout({ children }) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const location = useLocation();
    const role = localStorage.getItem('userRole');

    const navigation = [
        { name: 'Dashboard', href: '/dashboard', icon: Home, roles: ['Admin', 'Supervisor', 'Tecnico'] },
        { name: 'Inventario', href: '/inventory', icon: Package, roles: ['Admin', 'Supervisor'] },
        { name: 'Tareas', href: '/tasks', icon: CheckSquare, roles: ['Admin', 'Supervisor', 'Tecnico'] },
        { name: 'Clientes', href: '/clients', icon: Briefcase, roles: ['Admin', 'Supervisor'] },
        { name: 'Mapa', href: '/map', icon: MapPin, roles: ['Admin', 'Supervisor'] },
        { name: 'Usuarios', href: '/users', icon: Users, roles: ['Admin'] },
        { name: 'Mensajes', href: '/messages', icon: MessageSquare, roles: ['Admin', 'Supervisor'] },
        { name: 'Reportes', href: '/reports', icon: FileText, roles: ['Admin', 'Supervisor'] },
        { name: 'Ayuda', href: '/help', icon: HelpCircle, roles: ['Tecnico'] },
    ];

    // Filter nav based on role (simple check)
    // Note: userRole in localStorage might be lowercase or uppercase depending on backend enum. 
    // Backend Enum: 'Admin', 'Supervisor', 'Tecnico'.
    const filteredNav = navigation.filter(item => item.roles.includes(role));

    return (
        <div className="min-h-screen bg-slate-50 flex">
            {/* Mobile sidebar overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-gray-800 bg-opacity-75 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                ></div>
            )}

            {/* Sidebar */}
            <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="flex items-center justify-between h-16 px-6 bg-slate-800">
                    <span className="text-xl font-bold tracking-wider">SIGIS</span>
                    <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-gray-400 hover:text-white">
                        <X size={24} />
                    </button>
                </div>
                <nav className="mt-6 px-4 space-y-2">
                    {filteredNav.map((item) => {
                        const isActive = location.pathname === item.href;
                        return (
                            <Link
                                key={item.name}
                                to={item.href}
                                className={`flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors ${isActive
                                    ? 'bg-blue-600 text-white'
                                    : 'text-gray-300 hover:bg-slate-800 hover:text-white'
                                    }`}
                            >
                                <item.icon className="mr-3 h-5 w-5" />
                                {item.name}
                            </Link>
                        )
                    })}
                </nav>
                <div className="absolute bottom-0 w-full p-4 border-t border-slate-800 bg-slate-900">
                    <div className="flex items-center justify-between px-4 py-3">
                        <div>
                            <p className="text-sm font-medium text-white">Usuario</p>
                            <p className="text-xs text-xs text-gray-400">{role}</p>
                        </div>
                        <button
                            onClick={() => {
                                localStorage.clear();
                                window.location.href = '/';
                            }}
                            className="text-gray-400 hover:text-red-400 transition-colors"
                            title="Cerrar Sesión"
                        >
                            <LogOut size={20} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col overflow-hidden">
                {/* Mobile Header */}
                <header className="bg-white shadow-sm lg:hidden h-16 flex items-center px-4">
                    <button onClick={() => setSidebarOpen(true)} className="text-gray-500 focus:outline-none">
                        <Menu size={24} />
                    </button>
                    <span className="ml-4 text-lg font-semibold text-gray-800">Gestión</span>
                </header>

                {/* Page Content */}
                <main className="flex-1 overflow-x-hidden overflow-y-auto bg-slate-50">
                    {children}
                </main>
            </div>
        </div>
    );
}
