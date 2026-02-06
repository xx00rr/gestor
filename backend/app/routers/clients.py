from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import models
from app.schemas import ClienteCreate, ClienteResponse
from app.core.dependencies import get_current_user, get_current_supervisor
import csv
import codecs
import io

router = APIRouter()

@router.post("/", response_model=ClienteResponse)
async def create_cliente(
    cliente: ClienteCreate, 
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_supervisor)
):
    try:
        new_cliente = models.Cliente(
            nombre=cliente.nombre,
            direccion=cliente.direccion,
            telefono=cliente.telefono,
            email=cliente.email,
            latitud=cliente.latitud,
            longitud=cliente.longitud
        )
        db.add(new_cliente)
        db.commit()
        db.refresh(new_cliente)
        return new_cliente
    except Exception as e:
        db.rollback()
        print(f"Error creating client: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error interno BD: {str(e)}")

@router.get("/", response_model=List[ClienteResponse])
async def get_clientes(
    skip: int = 0, 
    limit: int = 100, 
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user)
):
    return db.query(models.Cliente).offset(skip).limit(limit).all()

@router.delete("/{id}")
async def delete_cliente(
    id: int,
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_supervisor)
):
    cliente = db.query(models.Cliente).filter(models.Cliente.id == id).first()
    if not cliente:
        raise HTTPException(status_code=404, detail="Cliente no encontrado")
    
    # Check dependencies (OTs)
    if client_has_dependencies(cliente, db):
         raise HTTPException(status_code=400, detail="No se puede eliminar: El cliente tiene Ordenes de Trabajo asociadas.")

    db.delete(cliente)
    db.commit()
    return {"message": "Cliente eliminado"}

def client_has_dependencies(cliente, db):
    # Simple check if client has OTs
    return db.query(models.OrdenTrabajo).filter(models.OrdenTrabajo.cliente_id == cliente.id).first() is not None

@router.post("/upload-csv")
async def upload_clients_csv(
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
        for row in csv_reader:
            if len(row) < 2: continue # Minimo nombre, direccion
            
            # Format: Nombre, Direccion, Telefono, Email, Latitud, Longitud
            nombre = row[0].strip()
            direccion = row[1].strip()
            telefono = row[2].strip() if len(row) > 2 else ""
            email = row[3].strip() if len(row) > 3 else ""
            lat = float(row[4]) if len(row) > 4 and row[4] else None
            lon = float(row[5]) if len(row) > 5 and row[5] else None
            
            new_cliente = models.Cliente(
                nombre=nombre,
                direccion=direccion,
                telefono=telefono,
                email=email,
                latitud=lat,
                longitud=lon
            )
            db.add(new_cliente)
            count += 1
            
        db.commit()
        return {"message": f"Procesados {count} clientes exitosamente"}
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error al procesar CSV: {str(e)}")
