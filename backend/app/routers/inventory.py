from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import models
from app.schemas import EquipoCreate, EquipoResponse, EquipoUpdate
from app.core.dependencies import get_current_user, get_current_supervisor
import csv
import io

router = APIRouter()

@router.post("/", response_model=EquipoResponse)
async def create_equipo(
    equipo: EquipoCreate, 
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_supervisor) # Solo Supervisors
):
    # Validar S/N único
    db_equipo = db.query(models.Equipo).filter(models.Equipo.numero_serie == equipo.numero_serie).first()
    if db_equipo:
        raise HTTPException(status_code=400, detail="Numero de serie ya registrado")
    
    new_equipo = models.Equipo(**equipo.model_dump())
    db.add(new_equipo)
    db.commit()
    db.refresh(new_equipo)
    return new_equipo

@router.get("/", response_model=List[EquipoResponse])
async def get_equipos(
    skip: int = 0, 
    limit: int = 100, 
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user) # Todos los usuarios autenticados
):
    equipos = db.query(models.Equipo).offset(skip).limit(limit).all()
    return equipos

@router.get("/{serie}", response_model=EquipoResponse)
async def get_equipo_by_serie(
    serie: str, 
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user)
):
    equipo = db.query(models.Equipo).filter(models.Equipo.numero_serie == serie).first()
    if not equipo:
        raise HTTPException(status_code=404, detail="Equipo no encontrado")
    return equipo

@router.delete("/{id}", status_code=204)
async def delete_equipo(
    id: int,
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_supervisor)
):
    equipo = db.query(models.Equipo).filter(models.Equipo.id == id).first()
    if not equipo:
        raise HTTPException(status_code=404, detail="Equipo no encontrado")
    
    # Validar que no esté instalado (Integridad)
    if equipo.estado == models.EstadoEquipo.INSTALADO:
         raise HTTPException(status_code=400, detail="No se puede eliminar un equipo instalado. Desinstálelo primero.")
         
    db.delete(equipo)
    db.commit()
    return None

@router.post("/upload-csv")
async def upload_inventory_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_supervisor)
):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="El archivo debe ser CSV")
    
    try:
        # Read file
        contents = await file.read()
        buffer = io.StringIO(contents.decode('utf-8'))
        csv_reader = csv.reader(buffer, delimiter=',')
        
        # Skip header
        header = next(csv_reader, None)
        
        count = 0
        errors = []
        for row_idx, row in enumerate(csv_reader, start=1):
            if len(row) < 3: 
                continue
            
            # Format: Marca, Modelo, Serial, MAC(Optional)
            marca = row[0].strip()
            modelo = row[1].strip()
            serial = row[2].strip()
            mac = row[3].strip() if len(row) > 3 else None
            
            # Check unique Serial
            existing = db.query(models.Equipo).filter(models.Equipo.numero_serie == serial).first()
            if existing:
                errors.append(f"Fila {row_idx}: Serial {serial} duplicado.")
                continue

            new_equipo = models.Equipo(
                marca=marca,
                modelo=modelo,
                numero_serie=serial,
                mac_address=mac,
                estado=models.EstadoEquipo.BODEGA
            )
            db.add(new_equipo)
            count += 1
            
        db.commit()
        return {
            "message": f"Procesados {count} equipos exitosamente.",
            "errors": errors
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error al procesar CSV: {str(e)}")
