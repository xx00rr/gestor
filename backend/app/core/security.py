from passlib.context import CryptContext
from datetime import datetime, timedelta
from typing import Optional
import jwt

# Configuración de Seguridad
# En producción, esto debe ir en variables de entorno
SECRET_KEY = "SUPER_SECRET_KEY_CAMBIAR_EN_PRODUCCION_CISO_MINDSET"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440 # 24 horas para facilitar trabajo en terreno

# Fix para compatibilidad con bcrypt 4.0.1 y passlib 1.7.4
# Passlib tiene un bug con versiones nuevas de bcrypt que causa AttributeError: module 'bcrypt' has no attribute '__about__'
# La solución común es usar bcrypt directamente o ajustar el contexto.
# Vamos a simplificar usando bcrypt puro para hashing si passlib da problemas, 
# pero intentaremos primero configurando el contexto correctamente para que no falle.

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt
