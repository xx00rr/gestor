from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import inventory, work_orders, auth, reports, clients, users, messages
from app.database import engine, Base
from sqlalchemy.orm import Session
from app.models import models
from app.core import security

# Crear tablas en DB al iniciar
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Sistema de Gestión de Operaciones - Seguridad",
    description="API avanzada con trazabilidad de activos y control de OTs.",
    version="2.0.0"
)

# Inicializar Admin si no existe (Solo para arranque fácil)
# En producción usar script de migración/seed
# Inicializar Admin y Migracciones
@app.on_event("startup")
def startup_tasks():
    from app.database import SessionLocal
    from sqlalchemy import text
    db = SessionLocal()
    try:
        # 1. Crear Admin Defecto
        user = db.query(models.Usuario).filter(models.Usuario.username == "admin").first()
        if not user:
            print("Creating default admin user...")
            hashed_pw = security.get_password_hash("admin")
            admin_user = models.Usuario(
                username="admin", 
                password_hash=hashed_pw,
                rol=models.RolUsuario.ADMIN,
                nombre_completo="Administrador Sistema"
            )
            db.add(admin_user)
            db.commit()
            print("Admin user created: admin / admin")
        
        # 2. Migración Manual de Esquema (Parche para evitar borrar volumenes)
        try:
            # Check columna latitud en clientes
            res = db.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name='clientes' AND column_name='latitud'"))
            if not res.first():
                print("⚠️ Detectada tabla Clientes desactualizada. Ejecutando migración automática...")
                db.execute(text("ALTER TABLE clientes ADD COLUMN latitud NUMERIC(9,6)"))
                db.execute(text("ALTER TABLE clientes ADD COLUMN longitud NUMERIC(9,6)"))
                db.commit()
                print("✅ Migración clientes completada.")
            
            # Check columna observaciones en ordenes_trabajo
            res_ot = db.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name='ordenes_trabajo' AND column_name='observaciones'"))
            if not res_ot.first():
                print("⚠️ Detectada tabla OTs desactualizada. Agregando 'observaciones'...")
                db.execute(text("ALTER TABLE ordenes_trabajo ADD COLUMN observaciones TEXT"))
                db.commit()
                print("✅ Migración OTs completada.")

        except Exception as e:
             print(f"Migration warning: {e}")
             db.rollback()

    finally:
        db.close()

origins = ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/v1/auth", tags=["Autenticación"])
app.include_router(inventory.router, prefix="/api/v1/inventory", tags=["Inventario"])
app.include_router(work_orders.router, prefix="/api/v1/work-orders", tags=["ordenes-trabajo"])
app.include_router(clients.router, prefix="/api/v1/clients", tags=["clientes"])
app.include_router(users.router, prefix="/api/v1/users", tags=["usuarios"])
app.include_router(reports.router, prefix="/api/v1/reports", tags=["reportes"])
app.include_router(messages.router, prefix="/api/v1/messages", tags=["mensajes"])

@app.get("/")
def read_root():
    return {"message": "API Operativa v2.0 - DB Conectada"}
