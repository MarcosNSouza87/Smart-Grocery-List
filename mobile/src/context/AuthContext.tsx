import React, { createContext, useContext, useState, useEffect } from 'react';
import { tokenStorage } from '../services/storage';
import { apiFetch, setUnauthorizedHandler } from '../services/api';
import { useRouter, useSegments } from 'expo-router';

interface User {
  id: string;
  name: string;
  email: string;
}

interface AuthContextData {
  user: User | null;
  loading: boolean;
  signIn: (email: string, pass: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const segments = useSegments();
  const router = useRouter();

  // An expired or revoked token sends the user back to the login screen
  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    async function loadStoredSession() {
      try {
        const storedToken = await tokenStorage.get();
        if (storedToken) {
          const profile = await apiFetch<User>('/users/me');
          setUser(profile);
        }
      } catch (error) {
        await tokenStorage.remove();
      } finally {
        setLoading(false);
      }
    }
    loadStoredSession();
  }, []);

  // Proteção de rotas com type-cast seguro
  useEffect(() => {
    if (loading) return;

    const inAuthGroup = (segments as string[])[0] === '(auth)';

    const atRoot = !(segments as string[])[0];

    if (!user && !inAuthGroup) {
      router.replace('/(auth)/login' as any);
    } else if (user && (inAuthGroup || atRoot)) {
      router.replace('/(app)/lists' as any);
    }
  }, [user, loading, segments]);

  const signIn = async (email: string, password: string) => {
    const data = await apiFetch<{ access_token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    await tokenStorage.set(data.access_token);
    setUser(data.user);
    router.replace('/(app)/lists' as any);
  };

  const signOut = async () => {
    await tokenStorage.remove();
    setUser(null);
    router.replace('/(auth)/login' as any);
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);