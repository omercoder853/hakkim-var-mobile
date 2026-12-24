import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { ENDPOINTS } from '@/constants/ApiConfig';
import { STORAGE_KEYS } from '@/constants/StorageKeys';
import {
  apiClient,
  registerAuthLifecycleHandlers,
  refreshAccessTokenIfExpired,
  resetAuthenticationState,
  type ApiResponse,
} from '@/services/ApiClient';
import { storage } from '../../storage/storage';
import { router } from 'expo-router';

export type AuthUser = {
  id: string;
  email: string;
  full_name: string | null;
  age: number | null;
  gender: string | null;
};

export type RegisterResult = {
  user: AuthUser | null;
  emailConfirmationRequired: boolean;
};

export type RegisterInput = {
  email: string;
  password: string;
  full_name: string;
  age: number;
  gender: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (input: RegisterInput) => Promise<RegisterResult>;
  logout: () => Promise<void>;
};

type AuthSession = {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseUser(value: unknown): AuthUser | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.email !== 'string') {
    return null;
  }

  return {
    id: value.id,
    email: value.email,
    full_name: typeof value.full_name === 'string' ? value.full_name : null,
    age: typeof value.age === 'number' ? value.age : null,
    gender: typeof value.gender === 'string' ? value.gender : null,
  };
}

function parseAuthSession(value: unknown): AuthSession | null {
  if (!isRecord(value)) {
    return null;
  }

  const session = isRecord(value.session) ? value.session : value;
  const accessToken = session.access_token;
  const refreshToken = session.refresh_token;
  const user = parseUser(value.user) ?? parseUser(session.user);

  if (
    typeof accessToken !== 'string' ||
    typeof refreshToken !== 'string' ||
    !user
  ) {
    return null;
  }

  return { accessToken, refreshToken, user };
}

function getErrorMessage(result: ApiResponse, operation: string): string {
  if (isRecord(result.data)) {
    const message = result.data.message ?? result.data.detail ?? result.data.error;
    if (typeof message === 'string' && message.length > 0) {
      return message;
    }
  }

  if (result.error) {
    return `${operation} failed: ${result.error}`;
  }

  return `${operation} failed (HTTP ${result.status}).`;
}

function ensureSuccessfulResponse(result: ApiResponse, operation: string): void {
  if (!result.ok) {
    throw new Error(getErrorMessage(result, operation));
  }
}

async function persistSession(session: AuthSession): Promise<void> {
  const [accessTokenSaved, refreshTokenSaved, userSaved] = await Promise.all([
    storage.setSecure(STORAGE_KEYS.SECURE.ACCESS_TOKEN, session.accessToken),
    storage.setSecure(STORAGE_KEYS.SECURE.REFRESH_TOKEN, session.refreshToken),
    storage.set(STORAGE_KEYS.SESSION.USER, session.user),
  ]);

  if (!accessTokenSaved || !refreshTokenSaved || !userSaved) {
    await storage.clearSession();
    throw new Error('Unable to save the authentication session on this device.');
  }
}

export function AuthContextProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      try {
        const [accessToken, refreshToken, storedUser] = await Promise.all([
          storage.getSecure(STORAGE_KEYS.SECURE.ACCESS_TOKEN),
          storage.getSecure(STORAGE_KEYS.SECURE.REFRESH_TOKEN),
          storage.get<AuthUser>(STORAGE_KEYS.SESSION.USER),
        ]);
        const validUser = parseUser(storedUser);

        if (accessToken && refreshToken && validUser) {
          const accessTokenReady = await refreshAccessTokenIfExpired(accessToken);
          if (accessTokenReady) {
            const latestUser = parseUser(
              await storage.get<AuthUser>(STORAGE_KEYS.SESSION.USER),
            );
            if (!latestUser) {
              console.error('[AuthContext] Failed to restore the user after checking token expiry.');
              await storage.clearSession();
            } else if (isMounted) {
              setUser(latestUser);
            }
          }
        } else if (accessToken || refreshToken || storedUser) {
          await storage.clearSession();
        }
      } catch (error) {
        console.error('[AuthContext] Failed to restore the session.', error);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void restoreSession();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(
    () =>
      registerAuthLifecycleHandlers({
        onSessionExpired: () => {
          setUser(null);
          router.replace('/login');
        },
        onUserUpdated: (value) => {
          const updatedUser = parseUser(value);
          if (!updatedUser) {
            console.error('[AuthContext] Refreshed session contained an invalid user.');
            return;
          }
          setUser(updatedUser);
        },
      }),
    [],
  );

  const login = useCallback(async (email: string, password: string) => {
    const result = await apiClient.post(
      ENDPOINTS.login,
      { email, password },
      { authenticated: false },
    );
    ensureSuccessfulResponse(result, 'Login');

    const session = parseAuthSession(result.data);
    if (!session) {
      throw new Error('Login returned an invalid authentication response.');
    }

    await persistSession(session);
    resetAuthenticationState();
    setUser(session.user);
    return session.user;
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    const result = await apiClient.post(
      ENDPOINTS.register,
      input,
      { authenticated: false },
    );
    ensureSuccessfulResponse(result, 'Registration');

    const emailConfirmationRequired =
      isRecord(result.data) && result.data.email_confirmation_required === true;
    const session = parseAuthSession(result.data);
    const responseUser =
      session?.user ?? (isRecord(result.data) ? parseUser(result.data.user) : null);

    return { user: responseUser, emailConfirmationRequired };
  }, []);

  const logout = useCallback(async () => {
    const cleared = await storage.clearSession();
    if (!cleared) {
      throw new Error('Unable to clear the saved authentication session.');
    }
    setUser(null);
    router.push('/login');
  }, []);

  const value = useMemo(
    () => ({ user, isLoading, isAuthenticated: user !== null, login, register, logout }),
    [user, isLoading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthContextProvider.');
  }
  return context;
}
