import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, setCsrf, setUnauthorizedHandler } from '#lib/api';

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const qc = useQueryClient();
  const [state, setState] = useState({ loading: true, me: null });

  const load = useCallback(async () => {
    try {
      const r = await api.get('/auth/me');
      setState({ loading: false, me: r.data });
    } catch {
      setState({ loading: false, me: null });
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => setState({ loading: false, me: null }));
    load();
  }, [load]);

  const login = async (email, password) => {
    const r = await api.post('/auth/login', { email, password });
    setCsrf(r.data.csrfToken); // login rotates the session, so the CSRF token changes too
    const { csrfToken, ...me } = r.data;
    qc.clear();
    setState({ loading: false, me });
    return me;
  };

  const logout = async () => {
    try { await api.post('/auth/logout'); } catch { /* already signed out */ }
    setCsrf(null);
    qc.clear();
    setState({ loading: false, me: null });
  };

  const value = useMemo(() => {
    const me = state.me;
    return {
      loading: state.loading, me, user: me?.user ?? null, reload: load, login, logout,
      can: (p) => Boolean(me && (me.isSuperAdmin || me.permissions.includes(p))),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, load]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);
