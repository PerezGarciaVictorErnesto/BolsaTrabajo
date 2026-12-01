# SQL Server 2022 Express con Full-Text Search; crea la base BolsaTrabajo al primer arranque.
# Contexto de construcción: la raíz del repositorio.
FROM mcr.microsoft.com/mssql/server:2022-latest

USER root

# Full-Text Search (necesario para la búsqueda por palabra clave)
RUN apt-get update \
 && apt-get install -y --no-install-recommends curl gnupg ca-certificates \
 && curl -fsSL https://packages.microsoft.com/keys/microsoft.asc | gpg --dearmor -o /usr/share/keyrings/microsoft.gpg \
 && echo "deb [arch=amd64 signed-by=/usr/share/keyrings/microsoft.gpg] https://packages.microsoft.com/ubuntu/22.04/mssql-server-2022 jammy main" > /etc/apt/sources.list.d/mssql-server-2022.list \
 && apt-get update \
 && apt-get install -y --no-install-recommends mssql-server-fts \
 && apt-get purge -y curl gnupg && apt-get autoremove -y \
 && rm -rf /var/lib/apt/lists/*

COPY database/bolsa_trabajo_creacion_bd.sql /docker/init.sql
COPY docker/db/entrypoint.sh /docker/entrypoint.sh
# Quita saltos de línea de Windows (CRLF) para que bash no falle
RUN sed -i 's/\r$//' /docker/entrypoint.sh /docker/init.sql && chmod +x /docker/entrypoint.sh

ENV ACCEPT_EULA=Y \
    MSSQL_PID=Express \
    MSSQL_MEMORY_LIMIT_MB=2048 \
    TZ=America/Mexico_City

EXPOSE 1433
ENTRYPOINT ["/docker/entrypoint.sh"]