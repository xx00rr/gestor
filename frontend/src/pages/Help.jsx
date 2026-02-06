import { useState } from 'react';
import { HelpCircle, MessageSquare, Check, ChevronDown, ChevronUp } from 'lucide-react';
import api from '../api/axios';

export default function Help() {
    const [openFaq, setOpenFaq] = useState(null);
    const [message, setMessage] = useState('');

    const faqs = [
        { q: "¿Cómo inicio una tarea en terreno?", a: "Selecciona la tarea desde 'Tareas', presiona 'Ver Detalle' y luego el botón azul 'Iniciar Tarea'. Asegúrate de tener el GPS activado." },
        { q: "¿Qué hago si el cliente no está?", a: "Debes bloquear la tarea. Entra al detalle, selecciona 'Bloquear', escoge 'Cliente Ausente' y agrega una descripción." },
        { q: "¿Cómo registro los equipos instalados?", a: "Al finalizar la tarea, el sistema automáticamente registrará los equipos que fueron asignados en la orden como 'Instalados'." },
        { q: "¿Es obligatorio subir fotos?", a: "Sí, para finalizar una instalación debes subir al menos una foto de evidencia (en esta versión demo es opcional pero recomendado)." }
    ];

    const handleSendMessage = async (e) => {
        e.preventDefault();
        try {
            await api.post('/messages/', { contenido: message });
            alert("Mensaje enviado al Supervisor correctamente.");
            setMessage("");
        } catch (error) {
            console.error(error);
            alert("Error enviando mensaje.");
        }
    };

    return (
        <div className="p-6 max-w-4xl mx-auto">
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2 mb-8">
                <HelpCircle /> Centro de Ayuda & Soporte
            </h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* FAQs */}
                <div>
                    <h2 className="text-xl font-semibold mb-4 text-slate-700">Preguntas Frecuentes</h2>
                    <div className="space-y-4">
                        {faqs.map((faq, idx) => (
                            <div key={idx} className="bg-white rounded-lg shadow-sm border border-slate-200">
                                <button
                                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                                    className="w-full flex justify-between items-center p-4 text-left font-medium text-slate-800 hover:bg-slate-50 transition-colors"
                                >
                                    {faq.q}
                                    {openFaq === idx ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                </button>
                                {openFaq === idx && (
                                    <div className="p-4 pt-0 text-slate-600 text-sm border-t border-slate-100 mt-2">
                                        {faq.a}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>

                    <h2 className="text-xl font-semibold mt-8 mb-4 text-slate-700">Checklist de Instalación</h2>
                    <ul className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 space-y-2">
                        <li className="flex items-center gap-2"><Check className="text-green-500" size={16} /> Verificar Orden de Trabajo</li>
                        <li className="flex items-center gap-2"><Check className="text-green-500" size={16} /> Confirmar Equipos en Buen Estado</li>
                        <li className="flex items-center gap-2"><Check className="text-green-500" size={16} /> Presentarse con el Cliente</li>
                        <li className="flex items-center gap-2"><Check className="text-green-500" size={16} /> Realizar Instalación</li>
                        <li className="flex items-center gap-2"><Check className="text-green-500" size={16} /> Pruebas de Funcionamiento</li>
                        <li className="flex items-center gap-2"><Check className="text-green-500" size={16} /> Firma y Cierre de OT</li>
                    </ul>
                </div>

                {/* Contact Form */}
                <div>
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 sticky top-6">
                        <h2 className="text-xl font-semibold mb-4 text-slate-700 flex items-center gap-2">
                            <MessageSquare /> Contactar Supervisor
                        </h2>
                        <p className="text-sm text-slate-500 mb-4">
                            Utiliza este canal para reportar incidentes graves o solicitar asistencia inmediata.
                        </p>
                        <form onSubmit={handleSendMessage} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Mensaje</label>
                                <textarea
                                    rows={5}
                                    className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                                    placeholder="Describe tu problema aquí..."
                                    value={message}
                                    onChange={e => setMessage(e.target.value)}
                                    required
                                />
                            </div>
                            <button
                                type="submit"
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg transition-colors"
                            >
                                Enviar Mensaje
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
