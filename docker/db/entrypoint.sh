#!/bin/bash
set -u
SQLCMD=/opt/mssql-tools/bin/sqlcmd
export MSSQL_SA_PASSWORD="${MSSQL_SA_PASSWORD:?Define MSSQL_SA_PASSWORD}"
export MSSQL_MEMORY_LIMIT_MB="${MSSQL_MEMORY_LIMIT_MB:-1400}"
export MSSQL_COLLATION="${MSSQL_COLLATION:-Modern_Spanish_CI_AS}"

/opt/mssql/bin/sqlservr &
PID=$!
trap 'kill -TERM $PID 2>/dev/null; wait $PID' TERM INT

echo "Esperando a SQL Server..."
for i in $(seq 1 90); do
  $SQLCMD -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -Q "SELECT 1" >/dev/null 2>&1 && break
  sleep 2
done

EXISTE=$($SQLCMD -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -h -1 -W -Q "SET NOCOUNT ON; SELECT COUNT(*) FROM sys.databases WHERE name = N'BolsaTrabajo'" 2>/dev/null | tr -d '[:space:]')
if [ "$EXISTE" = "0" ]; then
  echo "Creando la base de datos BolsaTrabajo..."
  $SQLCMD -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -I -b -f 65001 -i /docker/init.sql || echo "ERROR al ejecutar el script de creación."
else
  echo "La base de datos BolsaTrabajo ya existe."
fi
wait $PID
