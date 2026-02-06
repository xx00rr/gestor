from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session, joinedload
from typing import List
from app.database import get_db
from app.models import models
from app.schemas import MensajeCreate, MensajeResponse
from app.core.dependencies import get_current_user, get_current_supervisor

router = APIRouter()

@router.post("/", response_model=MensajeResponse)
async def create_mensaje(
    mensaje: MensajeCreate,
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user)
):
    new_mensaje = models.Mensaje(
        emisor_id=current_user.id,
        contenido=mensaje.contenido
    )
    db.add(new_mensaje)
    db.commit()
    db.refresh(new_mensaje)
    return new_mensaje

@router.get("/", response_model=List[MensajeResponse])
async def get_mensajes(
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_supervisor)
):
    # Admin/Supervisor ve TODOS los mensajes
    # Ordenados por fecha descendente
    return db.query(models.Mensaje).options(joinedload(models.Mensaje.emisor)).order_by(models.Mensaje.created_at.desc()).all()
