import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { SalespersonProfile } from '../shared/types.ts';

interface AppContextValue {
  path: string;
  navigate: (to: string) => void;
  ownerToken: string | null;
  ownerBusinessId: string | null;
  ownerName: string | null;
  setOwnerSession: (session: { token: string; businessId: string; ownerName: string } | null) => void;
  staffToken: string | null;
  activeSalesperson: SalespersonProfile | null;
  setStaffSession: (session: { token: string; activeSalesperson: SalespersonProfile } | null) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [path, setPath] = useState<string>(() => window.location.pathname || '/');
  const [ownerToken, setOwnerToken] = useState<string | null>(null);
  const [ownerBusinessId, setOwnerBusinessId] = useState<string | null>(null);
  const [ownerName, setOwnerName] = useState<string | null>(null);
  const [staffToken, setStaffToken] = useState<string | null>(null);
  const [activeSalesperson, setActiveSalesperson] = useState<SalespersonProfile | null>(null);

  useEffect(() => {
    const onPopState = () => setPath(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    const target = to.startsWith('/') ? to : `/${to}`;
    if (window.location.pathname !== target) {
      window.history.pushState({}, '', target);
    }
    setPath(target);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const setOwnerSession = useCallback(
    (session: { token: string; businessId: string; ownerName: string } | null) => {
      if (!session) {
        setOwnerToken(null);
        setOwnerBusinessId(null);
        setOwnerName(null);
      } else {
        setOwnerToken(session.token);
        setOwnerBusinessId(session.businessId);
        setOwnerName(session.ownerName);
      }
    },
    []
  );

  const setStaffSession = useCallback(
    (session: { token: string; activeSalesperson: SalespersonProfile } | null) => {
      if (!session) {
        setStaffToken(null);
        setActiveSalesperson(null);
      } else {
        setStaffToken(session.token);
        setActiveSalesperson(session.activeSalesperson);
      }
    },
    []
  );

  return (
    <AppContext.Provider
      value={{
        path,
        navigate,
        ownerToken,
        ownerBusinessId,
        ownerName,
        setOwnerSession,
        staffToken,
        activeSalesperson,
        setStaffSession,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
