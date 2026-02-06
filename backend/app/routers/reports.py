from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from fastapi.responses import Response
from datetime import datetime
from typing import Optional
from app.database import get_db
from app.models import models
from app.core.dependencies import get_current_supervisor, get_current_user
from app.utils.reports import generate_settlement_pdf

router = APIRouter()

@router.get("/settlement", response_class=Response)
async def get_settlement_report(
    start_date: str, # Format YYYY-MM-DD
    end_date: str,   # Format YYYY-MM-DD
    tecnico_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_supervisor)
):
    # Parse Fechas
    try:
        start = datetime.strptime(start_date, "%Y-%m-%d")
        end = datetime.strptime(end_date, "%Y-%m-%d").replace(hour=23, minute=59, second=59)
    except ValueError:
        raise HTTPException(status_code=400, detail="Formato de fecha inválido (use YYYY-MM-DD)")

    # Query Base
    query = db.query(models.OrdenTrabajo).filter(
        models.OrdenTrabajo.created_at >= start,
        models.OrdenTrabajo.created_at <= end,
        models.OrdenTrabajo.estado == models.EstadoOT.FINALIZADA
    )

    provider_name = "Todos"
    if tecnico_id:
        query = query.filter(models.OrdenTrabajo.tecnico_id == tecnico_id)
        tecnico = db.query(models.Usuario).filter(models.Usuario.id == tecnico_id).first()
        if tecnico:
            provider_name = tecnico.nombre_completo or tecnico.username

    # Eager loading para optimizar (traer relaciones)
    # SQLAlchemy lo hace lazy por defecto, pero accedemos en el loop del PDF,
    # lo cual es N+1 query problem, pero aceptable para MVP. Mejor sería usar joinedload.
    ots = query.all()

    if not ots:
        raise HTTPException(status_code=404, detail="No se encontraron instalaciones finalizadas en ese periodo")

    # Generar PDF
    pdf_bytes = generate_settlement_pdf(ots, provider_name, start_date, end_date)

    # Retornar como archivo descargable
    filename = f"Liquidacion_{provider_name}_{start_date}_{end_date}.pdf"
    
    return Response(
        content=bytes(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@router.get("/work-order/{id}", response_class=Response)
async def get_ot_report(
    id: int,
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user) # Allow all (logic check inside)
):
    # Obtener OT con relaciones eagerly loaded es mejor, pero lazy funciona
    # Validar permisos
    ot = db.query(models.OrdenTrabajo).filter(models.OrdenTrabajo.id == id).first()
    if not ot:
        raise HTTPException(status_code=404, detail="Orden no encontrada")
    
    # Permission Check
    if current_user.rol == models.RolUsuario.TECNICO:
        if ot.tecnico_id != current_user.id:
            raise HTTPException(status_code=403, detail="No tienes permiso para descargar este reporte.")
    
    from app.utils.reports import generate_ot_pdf
    pdf_bytes = generate_ot_pdf(ot)
    
    filename = f"Acta_OT_{id}.pdf"
    return Response(
        content=bytes(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
