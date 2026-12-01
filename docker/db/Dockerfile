# SQL Server 2022 con Full-Text Search; crea la base BolsaTrabajo al primer arranque.
# Contexto de construcción: la raíz del repositorio.
FROM mcr.microsoft.com/mssql/server:2022-latest
USER root
ENV ACCEPT_EULA=Y \
    MSSQL_PID=Express \
    MSSQL_MEMORY_LIMIT_MB=2048
CMD ["/opt/mssql-tools18/bin/sqlcmd"]FROM mcr.microsoft.com/mssql/server:2022-latest
RUN apt-get update \
 && apt-get install -y --no-install-recommends curl gnupg ca-certificates \
 && curl -fsSL https://packages.microsoft.com/keys/microsoft.asc | apt-key add - \
 && curl -fsSL https://packages.microsoft.com/config/ubuntu/22.04/mssql-server-2022.list -o /etc/apt/sources.list.d/mssql-server-2022.list \
 && apt-get update \
 && apt-get install -y --no-install-recommends mssql-server-fts \
 && apt-get purge -y curl gnupg && apt-get autoremove -y \
 && rm -rf /var/lib/apt/lists/*
COPY database/bolsa_trabajo_creacion_bd.sql /docker/init.sql
COPY docker/db/entrypoint.sh /docker/entrypoint.sh
RUN chmod +x /docker/entrypoint.sh
ENV ACCEPT_EULA=Y MSSQL_PID=Express TZ=America/Mexico_City
EXPOSE 1433
# Se ejecuta como root para poder escribir en el disco persistente de Render.
ENTRYPOINT ["/docker/entrypoint.sh"]
