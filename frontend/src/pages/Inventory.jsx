import { useState, useEffect, useRef } from 'react';
import { Package, Plus, Search, Upload, Download, LayoutGrid, List } from 'lucide-react';
import api from '../api/axios';

export default function Inventory() {
    const [equipos, setEquipos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const fileInputRef = useRef(null);

    const [formData, setFormData] = useState({
        marca: '',
        modelo: '',
        numero_serie: '',
        mac_address: '',
        estado: 'Bodega'
    });

    useEffect(() => {
        loadEquipos();
    }, []);

    const loadEquipos = async () => {
        try {
            const res = await api.get('/inventory/');
            setEquipos(res.data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async () => {
        try {
            await api.post('/inventory/', formData);
            setShowModal(false);
            setFormData({ marca: '', modelo: '', numero_serie: '', mac_address: '', estado: 'Bodega' });
            loadEquipos();
            alert("Equipo registrado.");
        } catch (error) {
            alert("Error: " + (error.response?.data?.detail || error.message));
        }
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);

        try {
            setLoading(true);
            const res = await api.post('/inventory/upload-csv', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            alert(res.data.message + (res.data.errors?.length ? `\nErrores:\n${res.data.errors.join('\n')}` : ''));
            setShowUploadModal(false);
            loadEquipos();
        } catch (error) {
            alert("Error subiendo CSV: " + (error.response?.data?.detail || error.message));
        } finally {
            setLoading(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    // Filter Logic
    const filteredEquipos = equipos.filter(eq =>
        eq.numero_serie.toLowerCase().includes(searchTerm.toLowerCase()) ||
        eq.modelo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        eq.marca.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="p-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                    <Package /> Inventario
                </h1>

                <div className="flex flex-wrap gap-2 items-center w-full md:w-auto">
                    {/* Search Bar */}
                    <div className="relative flex-1 md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                            type="text"
                            placeholder="Buscar serial, modelo..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                    </div>

                    <button
                        onClick={() => setShowUploadModal(true)}
                        className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                    >
                        <Upload size={20} /> <span className="hidden md:inline">Importar</span>
                    </button>
                    <button
                        onClick={() => setShowModal(true)}
                        className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                    >
                        <Plus size={20} /> <span className="hidden md:inline">Nuevo Equipo</span>
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Equipo</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">S/N</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Asignación</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {loading ? <tr><td colSpan="4" className="text-center p-4">Cargando...</td></tr> : filteredEquipos.map(eq => (
                            <tr key={eq.id}>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="text-sm font-medium text-gray-900">{eq.marca}</div>
                                    <div className="text-sm text-gray-500">{eq.modelo}</div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{eq.numero_serie}</td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                      ${eq.estado === 'Instalado' ? 'bg-green-100 text-green-800' :
                                            eq.estado === 'En Transito' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'}`}>
                                        {eq.estado}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    {eq.cliente_id ? `Cliente #${eq.cliente_id}` : '-'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Modal Crear */}
            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg max-w-md w-full p-6">
                        <h2 className="text-xl font-bold mb-4">Registrar Equipo</h2>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Marca</label>
                                <input
                                    type="text"
                                    value={formData.marca}
                                    onChange={e => setFormData({ ...formData, marca: e.target.value })}
                                    className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Modelo</label>
                                <input
                                    type="text"
                                    value={formData.modelo}
                                    onChange={e => setFormData({ ...formData, modelo: e.target.value })}
                                    className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Número de Serie</label>
                                <input
                                    type="text"
                                    value={formData.numero_serie}
                                    onChange={e => setFormData({ ...formData, numero_serie: e.target.value })}
                                    className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Dirección MAC (Opcional)</label>
                                <input
                                    type="text"
                                    value={formData.mac_address}
                                    onChange={e => setFormData({ ...formData, mac_address: e.target.value })}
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

            {/* Modal Import CSV */}
            {showUploadModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg max-w-md w-full p-6">
                        <h2 className="text-xl font-bold mb-4">Importar Inventario (CSV)</h2>
                        <div className="space-y-4">
                            <p className="text-sm text-slate-600">
                                Sube un archivo CSV con el siguiente formato (ignora cabecera):
                            </p>
                            <div className="bg-slate-100 p-3 rounded text-xs font-mono">
                                Marca, Modelo, NumeroSerie, MacAddress (Opc)
                            </div>
                            <a
                                href="data:text/csv;charset=utf-8,Marca,Modelo,Serial,MAC%0ADahua,IPC-123,SN001,AA:BB:CC:DD"
                                download="plantilla_inventario.csv"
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
