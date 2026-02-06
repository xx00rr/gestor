#!/bin/bash

# Script de instalación automática de Docker para Ubuntu 22.04
# Ejecutar con: sudo bash install_docker_ubuntu.sh

echo "Actualizando índices de paquetes..."
sudo apt-get update

echo "Instalando dependencias previas..."
sudo apt-get install -y ca-certificates curl gnupg

echo "Agregando la llave GPG oficial de Docker..."
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg

echo "Configurando el repositorio estable..."
echo \
  "deb [arch=\"$(dpkg --print-architecture)\" signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  \"$(. /etc/os-release && echo "$VERSION_CODENAME")\" stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

echo "Actualizando índices nuevamente..."
sudo apt-get update

echo "Instalando Docker Engine, CLI y Compose..."
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

echo "Habilitando servicio Docker..."
sudo systemctl enable docker
sudo systemctl start docker

echo "Verificando instalación..."
docker --version
docker compose version

echo "¡Instalación completada con éxito!"
echo "Nota: Si quieres ejecutar docker sin sudo, ejecuta: sudo usermod -aG docker \$USER"
