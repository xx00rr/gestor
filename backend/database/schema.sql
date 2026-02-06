-- Tipos de Estado (Enums)
-- Nota: En PostgreSQL, si los tipos ya existen, esto daría error, se puede envolver en un bloque DO si se requiere re-ejecución segura,
-- pero para un esquema inicial, asumimos DB limpia.

CREATE TYPE estado_equipo AS ENUM ('Bodega', 'En Transito', 'Instalado', 'Falla');
CREATE TYPE estado_ot AS ENUM ('Pendiente', 'En Proceso', 'Finalizada', 'Bloqueada');
CREATE TYPE motivo_bloqueo AS ENUM ('Cliente ausente', 'Problema tecnico', 'Falta material');
CREATE TYPE rol_usuario AS ENUM ('Admin', 'Supervisor', 'Tecnico');

-- Usuarios (para autenticación y asignación)
CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    nombre_completo VARCHAR(100),
    rol rol_usuario NOT NULL DEFAULT 'Tecnico',
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Clientes
CREATE TABLE clientes (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    direccion TEXT NOT NULL,
    telefono VARCHAR(50),
    email VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Inventario de Equipos
CREATE TABLE equipos (
    id SERIAL PRIMARY KEY,
    marca VARCHAR(100) NOT NULL,
    modelo VARCHAR(100) NOT NULL,
    numero_serie VARCHAR(100) UNIQUE NOT NULL,
    mac_address VARCHAR(100),
    estado estado_equipo DEFAULT 'Bodega',
    cliente_id INTEGER REFERENCES clientes(id), -- NULL si no está instalado
    fecha_instalacion TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Ordenes de Trabajo (OT)
CREATE TABLE ordenes_trabajo (
    id SERIAL PRIMARY KEY,
    cliente_id INTEGER REFERENCES clientes(id) NOT NULL,
    tecnico_id INTEGER REFERENCES usuarios(id),
    estado estado_ot DEFAULT 'Pendiente',
    
    -- Datos de bloqueo
    motivo_bloqueo motivo_bloqueo,
    descripcion_bloqueo TEXT,
    
    -- Datos de ejecución (Mobile)
    latitud_checkin DECIMAL(9,6),
    longitud_checkin DECIMAL(9,6),
    checkin_at TIMESTAMP,
    cerrada_at TIMESTAMP,
    
    -- Evidencia de cierre
    firma_cliente_url TEXT,
    evidencia_fotos_urls TEXT[], -- Array de strings para URLs
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de vinculación OT - Equipos (Muchos a Muchos o Uno a Muchos)
-- Permite saber qué equipos se manipularon en una OT específica.
-- Si la OT finaliza, estos equipos pasan a estado Instalado y se asignan al cliente.
CREATE TABLE ot_equipos (
    ot_id INTEGER REFERENCES ordenes_trabajo(id),
    equipo_id INTEGER REFERENCES equipos(id),
    accion VARCHAR(50) DEFAULT 'Instalacion', -- Instalacion, Retiro, Revision
    PRIMARY KEY (ot_id, equipo_id)
);

-- Índices para búsqueda rápida
CREATE INDEX idx_equipos_serie ON equipos(numero_serie);
CREATE INDEX idx_ot_estado ON ordenes_trabajo(estado);
CREATE INDEX idx_ot_tecnico ON ordenes_trabajo(tecnico_id);
