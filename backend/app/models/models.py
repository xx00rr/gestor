from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime, DECIMAL, Enum, Text, Table, ARRAY
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from app.database import Base

# Enums (Deben coincidir con la DB)
class EstadoEquipo(str, enum.Enum):
    BODEGA = 'Bodega'
    EN_TRANSITO = 'En Transito'
    INSTALADO = 'Instalado'
    FALLA = 'Falla'

class EstadoOT(str, enum.Enum):
    PENDIENTE = 'Pendiente'
    EN_PROCESO = 'En Proceso'
    FINALIZADA = 'Finalizada'
    BLOQUEADA = 'Bloqueada'

class RolUsuario(str, enum.Enum):
    ADMIN = 'Admin'
    SUPERVISOR = 'Supervisor'
    TECNICO = 'Tecnico'

class MotivoBloqueo(str, enum.Enum):
    CLIENTE_AUSENTE = 'Cliente ausente'
    PROBLEMA_TECNICO = 'Problema tecnico'
    FALTA_MATERIAL = 'Falta material'

# Tabla Asociativa para OT - Equipos
ot_equipos = Table('ot_equipos', Base.metadata,
    Column('ot_id', Integer, ForeignKey('ordenes_trabajo.id'), primary_key=True),
    Column('equipo_id', Integer, ForeignKey('equipos.id'), primary_key=True),
    Column('accion', String(50), default='Instalacion')
)

class Usuario(Base):
    __tablename__ = "usuarios"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True)
    password_hash = Column(String(255), nullable=False)
    nombre_completo = Column(String(100))
    rol = Column(Enum(RolUsuario), default=RolUsuario.TECNICO)
    activo = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relaciones
    # Relaciones
    ots_asignadas = relationship("OrdenTrabajo", back_populates="tecnico")
    mensajes_enviados = relationship("Mensaje", back_populates="emisor")

class Mensaje(Base):
    __tablename__ = "mensajes"
    id = Column(Integer, primary_key=True, index=True)
    emisor_id = Column(Integer, ForeignKey('usuarios.id'), nullable=False)
    contenido = Column(Text, nullable=False)
    leido = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    emisor = relationship("Usuario", back_populates="mensajes_enviados")

class Cliente(Base):
    __tablename__ = "clientes"
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String(255), nullable=False)
    direccion = Column(Text, nullable=False)
    telefono = Column(String(50))
    email = Column(String(255))
    latitud = Column(DECIMAL(9,6), nullable=True)
    longitud = Column(DECIMAL(9,6), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relaciones
    equipos_instalados = relationship("Equipo", back_populates="cliente")
    ordenes = relationship("OrdenTrabajo", back_populates="cliente")

class Equipo(Base):
    __tablename__ = "equipos"
    id = Column(Integer, primary_key=True, index=True)
    marca = Column(String(100))
    modelo = Column(String(100))
    numero_serie = Column(String(100), unique=True, index=True)
    mac_address = Column(String(100))
    estado = Column(Enum(EstadoEquipo), default=EstadoEquipo.BODEGA)
    
    cliente_id = Column(Integer, ForeignKey('clientes.id'), nullable=True)
    fecha_instalacion = Column(DateTime, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relaciones
    cliente = relationship("Cliente", back_populates="equipos_instalados")
    # Relación muchos a muchos con OTs
    ordenes = relationship("OrdenTrabajo", secondary=ot_equipos, back_populates="equipos")

class OrdenTrabajo(Base):
    __tablename__ = "ordenes_trabajo"
    id = Column(Integer, primary_key=True, index=True)
    cliente_id = Column(Integer, ForeignKey('clientes.id'), nullable=False)
    tecnico_id = Column(Integer, ForeignKey('usuarios.id'), nullable=True)
    estado = Column(Enum(EstadoOT), default=EstadoOT.PENDIENTE)

    # Bloqueo
    motivo_bloqueo = Column(Enum(MotivoBloqueo), nullable=True)
    descripcion_bloqueo = Column(Text, nullable=True)

    # Ejecución Mobile
    latitud_checkin = Column(DECIMAL(9,6), nullable=True)
    longitud_checkin = Column(DECIMAL(9,6), nullable=True)
    checkin_at = Column(DateTime, nullable=True)
    cerrada_at = Column(DateTime, nullable=True)

    # Evidencia
    firma_cliente_url = Column(Text, nullable=True)
    evidencia_fotos_urls = Column(ARRAY(Text), nullable=True)
    observaciones = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relaciones
    cliente = relationship("Cliente", back_populates="ordenes")
    tecnico = relationship("Usuario", back_populates="ots_asignadas")
    equipos = relationship("Equipo", secondary=ot_equipos, back_populates="ordenes")
