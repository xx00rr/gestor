from pydantic import BaseModel
from typing import List, Optional
from enum import Enum
from datetime import datetime

# Enums (Deben coincidir con models.py)
class EstadoEquipo(str, Enum):
    BODEGA = 'Bodega'
    EN_TRANSITO = 'En Transito'
    INSTALADO = 'Instalado'
    FALLA = 'Falla'

class EstadoOT(str, Enum):
    PENDIENTE = 'Pendiente'
    EN_PROCESO = 'En Proceso'
    FINALIZADA = 'Finalizada'
    BLOQUEADA = 'Bloqueada'

class MotivoBloqueo(str, Enum):
    CLIENTE_AUSENTE = 'Cliente ausente'
    PROBLEMA_TECNICO = 'Problema tecnico'
    FALTA_MATERIAL = 'Falta material'

class RolUsuario(str, Enum):
    ADMIN = 'Admin'
    SUPERVISOR = 'Supervisor'
    TECNICO = 'Tecnico'

# --- Equipos ---
class EquipoBase(BaseModel):
    marca: str
    modelo: str
    numero_serie: str
    mac_address: Optional[str] = None
    estado: EstadoEquipo = EstadoEquipo.BODEGA

class EquipoCreate(EquipoBase):
    pass

class EquipoUpdate(BaseModel):
    estado: Optional[EstadoEquipo] = None
    cliente_id: Optional[int] = None

class EquipoResponse(EquipoBase):
    id: int
    cliente_id: Optional[int]
    fecha_instalacion: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True

# --- Clientes ---
class ClienteBase(BaseModel):
    nombre: str
    direccion: str
    telefono: Optional[str] = None
    email: Optional[str] = None
    latitud: Optional[float] = None
    longitud: Optional[float] = None

class ClienteCreate(ClienteBase):
    pass

class ClienteResponse(ClienteBase):
    id: int
    created_at: datetime
    class Config:
        from_attributes = True

# --- Ordenes de Trabajo ---
class OTCreate(BaseModel):
    cliente_id: int
    tecnico_id: int # El supervisor asigna
    equipos_ids: Optional[List[int]] = None # Equipos a asignar (pasar a En Transito)

class OTUpdateStatus(BaseModel):
    estado: EstadoOT
    latitud: Optional[float] = None
    longitud: Optional[float] = None
    motivo_bloqueo: Optional[MotivoBloqueo] = None
    descripcion_bloqueo: Optional[str] = None
    firma_cliente_url: Optional[str] = None
    evidencia_fotos_urls: Optional[List[str]] = None
    equipos_instalados_ids: Optional[List[int]] = None
    observaciones: Optional[str] = None # Added for V5.1

class OTResponse(BaseModel):
    id: int
    cliente_id: int
    tecnico_id: Optional[int]
    estado: EstadoOT
    created_at: datetime
    checkin_at: Optional[datetime]
    cerrada_at: Optional[datetime]
    motivo_bloqueo: Optional[MotivoBloqueo]
    descripcion_bloqueo: Optional[str] = None
    observaciones: Optional[str] = None
    
    # Datos anidados para el frontend
    equipos: List[EquipoResponse] = []
    # Nota: Para incluir cliente, necesitamos evitar referencia circular o usar LateImport.
    # Por simplicidad, agregamos campos clave del cliente flatten o definimos ClienteResponse antes.
    # Como ClienteResponse ya esta definido arriba, podemos usarlo.
    cliente: Optional['ClienteResponse'] = None # Forward reference simple

    class Config:
        from_attributes = True

# --- Usuarios ---
class UserBase(BaseModel):
    username: str
    nombre_completo: Optional[str] = None
    rol: RolUsuario

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    activo: bool
    class Config:
        from_attributes = True

# --- Mensajes ---
class MensajeCreate(BaseModel):
    contenido: str

class MensajeResponse(BaseModel):
    id: int
    emisor_id: int
    contenido: str
    leido: bool
    created_at: datetime
    # Anidamos datos básicos del emisor para mostrar nombre en la lista
    emisor: Optional[UserBase] = None
    
    class Config:
        from_attributes = True
