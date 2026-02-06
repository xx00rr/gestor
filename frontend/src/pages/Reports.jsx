import { useState } from 'react';
import { FileText, Download } from 'lucide-react';
import api from '../api/axios';

export default function Reports() {
    const [dates, setDates] = useState({
        start: '',
        end: new Date().toISOString().split('T')[0]
    });
    const [loading, setLoading] = useState(false);

    const handleDownload = async (e) => {
        e.preventDefault();
        if (!dates.start || !dates.end) {
            alert("Seleccione rango de fechas");
            return;
        }

        setLoading(true);
        try {
            const response = await api.get('/reports/settlement', {
                params: {
                    start_date: dates.start,
                    end_date: dates.end
                },
                responseType: 'blob' // Importante para archivos binarios
            });

            // Iniciar descarga
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Reporte_${dates.start}_${dates.end}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();

        } catch (error) {
            alert("Error descargando reporte. Verifique que existan datos en ese rango.");
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-6">
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2 mb-6">
                <FileText /> Reportes y Liquidaciones
            </h1>

            <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200 max-w-2xl">
                <h2 className="text-lg font-medium mb-4">Generar Liquidación de Instalaciones</h2>
                <p className="text-sm text-slate-500 mb-6">
                    Descarga un reporte PDF detallado con todas las instalaciones finalizadas en un periodo.
                    Incluye Hash SHA-256 de seguridad al pie de página.
                </p>

                <form onSubmit={handleDownload} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Fecha Inicio</label>
                            <input
                                type="date"
                                value={dates.start}
                                onChange={e => setDates({ ...dates, start: e.target.value })}
                                className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Fecha Fin</label>
                            <input
                                type="date"
                                value={dates.end}
                                onChange={e => setDates({ ...dates, end: e.target.value })}
                                className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                                required
                            />
                        </div>
                    </div>

                    <div className="pt-4">
                        <button
                            type="submit"
                            disabled={loading}
                            className={`flex items-center justify-center w-full py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white 
                    ${loading ? 'bg-blue-400' : 'bg-blue-600 hover:bg-blue-700'} transition-colors`}
                        >
                            <Download className="mr-2" size={20} />
                            {loading ? 'Generando PDF...' : 'Descargar Reporte PDF'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
