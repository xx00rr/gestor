import { useState, useEffect } from 'react';
import { MessageSquare, User, Clock, ChevronRight, X } from 'lucide-react';
import api from '../api/axios';

export default function Messages() {
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedTech, setSelectedTech] = useState(null); // ID of selected tech

    useEffect(() => {
        loadMessages();
        const interval = setInterval(loadMessages, 30000);
        return () => clearInterval(interval);
    }, []);

    const loadMessages = async () => {
        try {
            const res = await api.get('/messages/');
            setMessages(res.data);
            setLoading(false);
        } catch (error) {
            console.error(error);
            setLoading(false);
        }
    };

    // Group messages by Technician (Emisor)
    // Structure: { techId: { details: UserObj, messages: [MsgObj] } }
    const groupedMessages = messages.reduce((acc, msg) => {
        const techId = msg.emisor_id;
        if (!acc[techId]) {
            acc[techId] = {
                details: msg.emisor,
                messages: [],
                lastMessage: msg.created_at
            };
        }
        acc[techId].messages.push(msg);
        // Ensure chronological order in group if needed, relying on API sort for overall
        return acc;
    }, {});

    const technicians = Object.values(groupedMessages).sort((a, b) =>
        new Date(b.lastMessage) - new Date(a.lastMessage)
    );

    return (
        <div className="p-6 h-[calc(100vh-64px)] flex flex-col">
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2 mb-6">
                <MessageSquare /> Centro de Mensajería
            </h1>

            <div className="flex-1 flex gap-6 overflow-hidden">
                {/* Left: Technicians Grid/List */}
                <div className={`${selectedTech ? 'hidden md:block w-1/3' : 'w-full'} overflow-y-auto pr-2`}>
                    {loading ? <p>Cargando...</p> : technicians.length === 0 ? <p className="text-slate-500">No hay mensajes.</p> : (
                        <div className="space-y-4">
                            {technicians.map((group) => (
                                <div
                                    key={group.details?.id || 'unknown'}
                                    onClick={() => setSelectedTech(group)}
                                    className={`bg-white p-4 rounded-xl border cursor-pointer hover:shadow-md transition-all
                                        ${selectedTech?.details?.id === group.details?.id ? 'border-blue-500 ring-1 ring-blue-500' : 'border-slate-200'}`}
                                >
                                    <div className="flex items-center gap-3 mb-3">
                                        <div className="bg-slate-100 p-2 rounded-full text-slate-600">
                                            <User size={20} />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-slate-900">
                                                {group.details?.nombre_completo || group.details?.username || 'Desconocido'}
                                            </h3>
                                            <p className="text-xs text-slate-500">{group.details?.rol}</p>
                                        </div>
                                    </div>
                                    <div className="text-sm text-slate-600 line-clamp-2 bg-slate-50 p-2 rounded">
                                        "{group.messages[0].contenido}"
                                    </div>
                                    <div className="mt-2 flex justify-between items-center text-xs text-slate-400">
                                        <span>{group.messages.length} mensajes</span>
                                        <span>{new Date(group.messages[0].created_at).toLocaleDateString()}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Right: Conversation View */}
                {selectedTech && (
                    <div className="flex-1 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col overflow-hidden fixed inset-0 z-50 md:static md:z-auto m-4 md:m-0">
                        {/* Header */}
                        <div className="p-4 border-b flex justify-between items-center bg-slate-50">
                            <div className="flex items-center gap-3">
                                <User className="text-slate-500" />
                                <div>
                                    <h2 className="font-bold text-slate-800">
                                        {selectedTech.details?.nombre_completo || selectedTech.details?.username}
                                    </h2>
                                    <p className="text-xs text-slate-500">Historial de Conversación</p>
                                </div>
                            </div>
                            <button onClick={() => setSelectedTech(null)} className="md:hidden p-2 text-slate-500">
                                <X />
                            </button>
                        </div>

                        {/* Messages List */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
                            {selectedTech.messages.map((msg) => (
                                <div key={msg.id} className="flex flex-col items-start">
                                    <div className="bg-white p-3 rounded-tr-xl rounded-br-xl rounded-bl-xl shadow-sm border border-slate-100 max-w-[80%]">
                                        <p className="text-slate-800 text-sm whitespace-pre-wrap">{msg.contenido}</p>
                                    </div>
                                    <span className="text-[10px] text-slate-400 mt-1 ml-1">
                                        {new Date(msg.created_at).toLocaleString()}
                                    </span>
                                </div>
                            ))}
                        </div>

                        {/* Footer (Reply Placeholder) */}
                        <div className="p-4 border-t bg-white">
                            <p className="text-xs text-center text-slate-400 italic">
                                Solo lectura. Para responder, contactar directamente al técnico.
                            </p>
                        </div>
                    </div>
                )}

                {/* Empty State for Right Panel */}
                {!selectedTech && (
                    <div className="hidden md:flex flex-1 items-center justify-center bg-slate-50 rounded-xl border border-dashed border-slate-300 text-slate-400 flex-col gap-2">
                        <MessageSquare size={48} className="opacity-20" />
                        <p>Selecciona un técnico para ver sus mensajes</p>
                    </div>
                )}
            </div>
        </div>
    );
}
