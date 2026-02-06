from fpdf import FPDF
from datetime import datetime
import hashlib

class PDFReport(FPDF):
    def header(self):
        self.set_font('Helvetica', 'B', 15)
        self.cell(0, 10, 'Reporte de Liquidación de Instalaciones', align='C')
        self.ln(5)
        self.set_font('Helvetica', 'I', 10)
        self.cell(0, 10, 'Sistema de Gestión de Operaciones - SIGIS', align='C')
        self.ln(20)

    def footer(self):
        self.set_y(-30)
        self.set_font('Helvetica', 'I', 8)
        self.cell(0, 10, f'Página {self.page_no()}/{{nb}}', align='C')
        self.ln(5)
        # Espacio para el Hash se llena externamente o al final, pero aquí ponemos placeholder si queremos
        # Mejor manejo el hash al final del contenido.

def generate_settlement_pdf(data_ots: list, provider_name: str, start_date: str, end_date: str, total_amount: float = 0.0):
    pdf = PDFReport()
    pdf.add_page()
    pdf.set_auto_page_break(auto=True, margin=35)
    
    # --- Información General ---
    pdf.set_font('Helvetica', 'B', 12)
    pdf.cell(0, 10, f'Proveedor: {provider_name}', ln=True)
    pdf.cell(0, 10, f'Periodo: {start_date} al {end_date}', ln=True)
    pdf.ln(10)

    # --- Tabla de Detalles ---
    pdf.set_font('Helvetica', 'B', 10)
    pdf.set_fill_color(200, 220, 255)
    
    # Encabezados
    col_widths = [20, 30, 60, 40, 40] # ID, Fecha, Cliente, Estado, S/N Equipos
    headers = ['ID OT', 'Fecha', 'Cliente', 'Estado', 'Equipos (S/N)']
    
    for i, h in enumerate(headers):
        pdf.cell(col_widths[i], 10, h, border=1, fill=True, align='C')
    pdf.ln()

    # Data
    pdf.set_font('Helvetica', '', 9)
    integrity_string = f"{provider_name}|{start_date}|{end_date}" # Base para el hash
    
    for ot in data_ots:
        sn_list = ", ".join([eq.numero_serie for eq in ot.equipos])
        
        # Datos para hash
        integrity_string += f"|{ot.id}-{ot.estado}-{sn_list}"
        
        # Guardar altura actual
        x_start = pdf.get_x()
        y_start = pdf.get_y()
        
        # Calcular altura máxima de la fila (especialmente por S/N largos)
        # MultiCell simulado para calcular altura? FPDF2 tiene celdas simples.
        # Simplificación: Usamos multicell solo para equipos si es necesario, pero Cell recorta.
        # Para mantenerlo simple en este MVP, usaremos Cell y truncamos si es muy largo visualmente
        
        pdf.cell(col_widths[0], 10, str(ot.id), border=1, align='C')
        pdf.cell(col_widths[1], 10, ot.cerrada_at.strftime("%Y-%m-%d") if ot.cerrada_at else "-", border=1, align='C')
        pdf.cell(col_widths[2], 10, ot.cliente.nombre[:25], border=1) # Truncate nombre
        pdf.cell(col_widths[3], 10, ot.estado.value, border=1, align='C')
        pdf.cell(col_widths[4], 10, sn_list if sn_list else "-", border=1)
        pdf.ln()

    pdf.ln(10)
    
    # --- Resumen ---
    pdf.set_font('Helvetica', 'B', 12)
    pdf.cell(0, 10, f'Total Instalaciones Finalizadas: {len(data_ots)}', ln=True)
    # pdf.cell(0, 10, f'Monto Total Estimado: ${total_amount}', ln=True) # Si hubiera costos

    # --- Hash de Integridad ---
    sha256_hash = hashlib.sha256(integrity_string.encode('utf-8')).hexdigest()
    
    pdf.ln(15)
    pdf.set_font('Courier', '', 8)
    pdf.set_text_color(100, 100, 100)
    pdf.multi_cell(0, 5, f"Firma Digital de Integridad (SHA-256):\n{sha256_hash}\nEste documento es válido solo si el hash coincide con los registros del sistema SIGIS.")
    
    # Retornar bytes
    return pdf.output()

def generate_ot_pdf(ot):
    pdf = PDFReport()
    pdf.add_page()
    
    # Encabezado Detalle OT
    pdf.set_font('Helvetica', 'B', 14)
    pdf.cell(0, 10, f'Acta de Instalación - Orden #{ot.id}', ln=True, align='C')
    pdf.ln(5)

    # Info Cliente
    pdf.set_font('Helvetica', 'B', 12)
    pdf.set_fill_color(240, 240, 240)
    pdf.cell(0, 8, 'Datos del Cliente y Servicio', fill=True, ln=True)
    pdf.set_font('Helvetica', '', 10)
    pdf.cell(0, 6, f"Cliente: {ot.cliente.nombre}", ln=True)
    pdf.cell(0, 6, f"Dirección: {ot.cliente.direccion}", ln=True)
    pdf.cell(0, 6, f"Teléfono: {ot.cliente.telefono or 'N/A'}", ln=True)
    pdf.cell(0, 6, f"Email: {ot.cliente.email or 'N/A'}", ln=True)
    pdf.ln(2)
    
    # Info Tecnico y Tiempos
    pdf.set_font('Helvetica', 'B', 10)
    pdf.cell(0, 6, 'Detalle Operativo:', ln=True)
    pdf.set_font('Helvetica', '', 10)
    tech_name = ot.tecnico.nombre_completo or ot.tecnico.username if ot.tecnico else "Sin Asignar"
    pdf.cell(0, 6, f"Técnico Responsable: {tech_name}", ln=True)
    
    start_time = ot.checkin_at.strftime('%Y-%m-%d %H:%M') if ot.checkin_at else ot.created_at.strftime('%Y-%m-%d %H:%M')
    end_time = ot.cerrada_at.strftime('%Y-%m-%d %H:%M') if ot.cerrada_at else "En Proceso"
    
    pdf.cell(0, 6, f"Inicio Tarea (Check-in): {start_time}", ln=True)
    pdf.cell(0, 6, f"Término Tarea: {end_time}", ln=True)
    pdf.ln(5)

    # Info Equipos
    pdf.set_font('Helvetica', 'B', 12)
    pdf.cell(0, 8, 'Equipos Asignados e Instalados', fill=True, ln=True)
    pdf.set_font('Helvetica', '', 10)
    
    if ot.equipos:
    # Header tabla equipos
        pdf.set_font('Helvetica', 'B', 9)
        pdf.cell(30, 6, 'Marca', 1)
        pdf.cell(30, 6, 'Modelo', 1)
        pdf.cell(40, 6, 'Serial (S/N)', 1)
        pdf.cell(40, 6, 'Estado', 1)
        pdf.ln()
        
        pdf.set_font('Helvetica', '', 9)
        for eq in ot.equipos:
            estado = eq.estado.value
            pdf.cell(30, 6, eq.marca[:15], 1)
            pdf.cell(30, 6, eq.modelo[:15], 1)
            pdf.cell(40, 6, eq.numero_serie[:20], 1)
            pdf.cell(40, 6, estado, 1)
            pdf.ln()
    else:
        pdf.cell(0, 8, "No hay equipos registrados en esta orden.", ln=True)
    
    pdf.ln(5)

    # Info Cierre y Notas
    if ot.estado == "Finalizada":
        pdf.set_font('Helvetica', 'B', 12)
        pdf.cell(0, 8, 'Cierre y Observaciones', fill=True, ln=True)
        pdf.set_font('Helvetica', '', 10)
        
        # Notas
        notes = ot.observaciones if ot.observaciones else "Sin observaciones registradas."
        pdf.multi_cell(0, 6, f"Notas del Técnico:\n{notes}")
        pdf.ln(2)
        
        if ot.firma_cliente_url:
             pdf.cell(0, 8, f"Firma Digital (Ref): {ot.firma_cliente_url[:50]}...", ln=True)
    else:
        pdf.set_font('Helvetica', 'I', 10)
        pdf.cell(0, 10, f"Estado Actual: {ot.estado.value} - Documento Preliminar", ln=True)

    # Hash
    integrity = f"OT-{ot.id}-{ot.cliente_id}-{ot.created_at}"
    sha256 = hashlib.sha256(integrity.encode('utf-8')).hexdigest()
    pdf.ln(20)
    pdf.set_font('Courier', '', 8)
    pdf.multi_cell(0, 5, f"Hash Integridad: {sha256}")
    
    return pdf.output()
