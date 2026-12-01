#!/bin/bash
set -e

# Arranca SQL Server en segundo plano
/opt/mssql/bin/sqlservr &
PID=$!

SQLCMD=/opt/mssql-tools18/bin/sqlcmd
run_sql() {
  "$SQLCMD" -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -b "$@"
}

echo "Esperando a SQL Server..."
for i in $(seq 1 60); do
  if run_sql -Q "SELECT 1" > /dev/null 2>&1; then
    echo "SQL Server listo."
    break
  fi
  if ! kill -0 "$PID" 2>/dev/null; then
    echo "ERROR: SQL Server se detuvo durante el arranque."
    exit 1
  fi
  sleep 2
done

EXISTE=$(run_sql -h -1 -W -Q "SET NOCOUNT ON; SELECT CASE WHEN DB_ID('BolsaTrabajo') IS NULL THEN 0 ELSE 1 END" | tr -d '[:space:]')

if [ "$EXISTE" = "1" ]; then
  echo "La base de datos BolsaTrabajo ya existe."
else
  echo "Creando la base de datos BolsaTrabajo..."
  run_sql -i /docker/init.sql
  echo "Base de datos BolsaTrabajo creada."
fi

# Mantiene el contenedor vivo mientras SQL Server corra
wait "$PID"