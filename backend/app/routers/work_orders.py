from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List
from app.database import get_db
from app.models import models
from app.schemas import OTCreate, OTResponse, OTUpdateStatus, EstadoOT, EstadoEquipo
from app.core.dependencies import get_current_user, get_current_supervisor

router = APIRouter()

@router.post("/", response_model=OTResponse)
async def create_ot(
    ot: OTCreate, 
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_supervisor) # Solo Supervisors crean OTs
):
    # Crear OT
    new_ot = models.OrdenTrabajo(
        cliente_id=ot.cliente_id,
        tecnico_id=ot.tecnico_id,
        estado=EstadoOT.PENDIENTE
    )
    db.add(new_ot)
    db.flush() # Obtener ID

    # Si hay equipos asignados inicialmente, pasarlos a EN TRANSITO
    if ot.equipos_ids:
        for eq_id in ot.equipos_ids:
            equipo = db.query(models.Equipo).filter(models.Equipo.id == eq_id).first()
            if equipo:
                if equipo.estado == EstadoEquipo.BODEGA:
                   equipo.estado = EstadoEquipo.EN_TRANSITO
                   # Asociar a la OT para trazabilidad inmediata
                   new_ot.equipos.append(equipo)
            else:
                # Warning
                pass

    db.commit()
    db.refresh(new_ot)
    return new_ot

from sqlalchemy.orm import Session, joinedload

# ... imports ...

@router.put("/{id}/status", response_model=OTResponse)
async def update_ot_status(
    id: int, 
    status_update: OTUpdateStatus, 
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user)
):
    ot = db.query(models.OrdenTrabajo).filter(models.OrdenTrabajo.id == id).first()
    if not ot:
        raise HTTPException(status_code=404, detail="OT no encontrada")
    
    # Lógica de permisos
    if current_user.rol == models.RolUsuario.TECNICO:
        if ot.tecnico_id != current_user.id:
             raise HTTPException(status_code=403, detail="No puedes modificar una OT asignada a otro técnico")
        
        # Tecnico NO puede desbloquear
        if ot.estado == EstadoOT.BLOQUEADA and status_update.estado != EstadoOT.BLOQUEADA:
             raise HTTPException(status_code=403, detail="Solo un supervisor puede desbloquear una tarea.")

    # Logica Supervisor (Desbloquear / Reasignar)
    if current_user.rol in [models.RolUsuario.SUPERVISOR, models.RolUsuario.ADMIN]:
        # Si supervisor cambia estado de Bloqueada a Pendiente (Reinicio)
        if ot.estado == EstadoOT.BLOQUEADA and status_update.estado == EstadoOT.PENDIENTE:
            ot.motivo_bloqueo = None
            ot.descripcion_bloqueo = None
            # Podria reasignar aqui si viniera tecnico_id en body, pero por ahora solo status
    
    nuevo_estado = status_update.estado
    
    # ... (Resto de logica de validacion bloqueo y checkin igual) ...
    # 1. Validación de Bloqueo
    if nuevo_estado == EstadoOT.BLOQUEADA:
        if not status_update.motivo_bloqueo or not status_update.descripcion_bloqueo:
             # Si ya estaba bloqueada y solo actualizamos info, ok. Si es nuevo bloqueo, exigir.
             if ot.estado != EstadoOT.BLOQUEADA:
                raise HTTPException(status_code=400, detail="Motivo y descripción obligatorios para bloquear.")
        
        if status_update.motivo_bloqueo: ot.motivo_bloqueo = status_update.motivo_bloqueo
        if status_update.descripcion_bloqueo: ot.descripcion_bloqueo = status_update.descripcion_bloqueo

    # 2. Check-in (GPS)
    if nuevo_estado == EstadoOT.EN_PROCESO and ot.estado == EstadoOT.PENDIENTE:
        ot.checkin_at = datetime.utcnow()
        if status_update.latitud:
            ot.latitud_checkin = status_update.latitud
        if status_update.longitud:
            ot.longitud_checkin = status_update.longitud
    
    # 3. Cierre y Trigger de Inventario
    if nuevo_estado == EstadoOT.FINALIZADA:
        # Validar evidencias
        if not status_update.firma_cliente_url:
            raise HTTPException(status_code=400, detail="Firma del cliente obligatoria.")
        
        ot.cerrada_at = datetime.utcnow()
        ot.firma_cliente_url = status_update.firma_cliente_url
        if status_update.evidencia_fotos_urls:
            ot.evidencia_fotos_urls = status_update.evidencia_fotos_urls
        if status_update.observaciones:
            ot.observaciones = status_update.observaciones
        
        # TRANSACTION TRIGGER: Actualizar equipos
        if status_update.equipos_instalados_ids:
            for eq_id in status_update.equipos_instalados_ids:
                equipo = db.query(models.Equipo).filter(models.Equipo.id == eq_id).first()
                if equipo:
                    if equipo.estado == EstadoEquipo.INSTALADO:
                         pass
                    
                    equipo.estado = EstadoEquipo.INSTALADO
                    equipo.cliente_id = ot.cliente_id
                    equipo.fecha_instalacion = datetime.utcnow()
                    
                    # Vincular a la OT si no estaba
                    if equipo not in ot.equipos:
                        ot.equipos.append(equipo)
    
    ot.estado = nuevo_estado
    db.commit()
    db.refresh(ot)
    return ot

@router.get("/", response_model=List[OTResponse])
async def get_work_orders(
    skip: int = 0, 
    limit: int = 100, 
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user)
):
    query = db.query(models.OrdenTrabajo).options(
        joinedload(models.OrdenTrabajo.equipos),
        joinedload(models.OrdenTrabajo.cliente)
    )

    if current_user.rol == models.RolUsuario.TECNICO:
        query = query.filter(models.OrdenTrabajo.tecnico_id == current_user.id)
        
    return query.offset(skip).limit(limit).all()
