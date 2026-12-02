
import { createContext, useContext, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, type Usuario } from './api';

type Ctx = {
  usuario: Usuario | null;
  cargando: boolean;
  refrescar: () => void;
  salir: () => Promise<void>;
};

const AuthCtx = createContext<Ctx>({
  usuario: null,
  cargando: true,
  refrescar: () => {},
  salir: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();

  const q = useQuery({
    queryKey: ['me'],
    retry: false,
    queryFn: async () => {
      try {
        return await api.get<Usuario>('/api/auth/me');
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null;
        throw e;
      }
    },
  });

  const refrescar = () => {
    qc.invalidateQueries({ queryKey: ['me'] });
  };

  const salir = async () => {
    await api.post('/api/auth/logout');
    qc.clear();
    window.location.reload();
  };

  return (
    <AuthCtx.Provider
      value={{
        usuario: q.data ?? null,
        cargando: q.isLoading,
        refrescar,
        salir,
      }}
    >
      {children}
    </AuthCtx.Provider>
  );
}

export const useAuth = () => useContext(AuthCtx);
