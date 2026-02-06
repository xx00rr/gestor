from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from app.database import get_db
from app.models import models
from app.models.models import RolUsuario
from app.schemas import UserCreate, UserResponse
from app.core.dependencies import get_current_user, get_current_supervisor
from app.core.security import get_password_hash

router = APIRouter()

@router.post("/", response_model=UserResponse)
async def create_user(
    user: UserCreate,
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_supervisor)
):
    # Validar username unico
    if db.query(models.Usuario).filter(models.Usuario.username == user.username).first():
        raise HTTPException(status_code=400, detail="El nombre de usuario ya existe")
    
    hashed_password = get_password_hash(user.password)
    new_user = models.Usuario(
        username=user.username,
        password_hash=hashed_password,
        nombre_completo=user.nombre_completo,
        rol=user.rol
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@router.get("/", response_model=List[UserResponse])
async def get_users(
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_supervisor)
):
    return db.query(models.Usuario).all()

@router.get("/installers", response_model=List[UserResponse])
async def get_installers(
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user)
):
    # Retornar usuarios con rol Tecnico
    return db.query(models.Usuario).filter(models.Usuario.rol == models.RolUsuario.TECNICO).all()

@router.delete("/{id}", status_code=204)
async def delete_user(
    id: int,
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_supervisor)
):
    if current_user.rol != models.RolUsuario.ADMIN:
        raise HTTPException(status_code=403, detail="Solo Admin puede eliminar usuarios")

    user = db.query(models.Usuario).filter(models.Usuario.id == id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
        
    db.delete(user)
    db.commit()
    return None

class UserUpdate(BaseModel):
    nombre_completo: Optional[str] = None
    rol: Optional[RolUsuario] = None
    activo: Optional[bool] = None

@router.put("/{id}", response_model=UserResponse)
async def update_user(
    id: int, 
    user_update: UserUpdate,
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_supervisor)
):
    if current_user.rol != models.RolUsuario.ADMIN:
         raise HTTPException(status_code=403, detail="Solo Admin puede editar usuarios")
         
    user = db.query(models.Usuario).filter(models.Usuario.id == id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    
    if user_update.nombre_completo is not None:
        user.nombre_completo = user_update.nombre_completo
    if user_update.rol is not None:
        user.rol = user_update.rol
    if user_update.activo is not None:
        user.activo = user_update.activo
        
    db.commit()
    db.refresh(user)
    return user
