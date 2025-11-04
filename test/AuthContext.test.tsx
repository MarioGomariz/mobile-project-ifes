import React from 'react';
import { renderHook, waitFor, act } from '@testing-library/react-native';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { onAuthStateChanged } from 'firebase/auth';

// Mock dependencies
jest.mock('../services/authService');
jest.mock('firebase/auth');
jest.mock('../config/firebase', () => ({
  auth: {},
  db: {},
}));

describe('Contexto de Autenticación', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('debería lanzar error cuando useAuth se usa fuera de AuthProvider', () => {
    // Suppress console.error for this test
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => {
      renderHook(() => useAuth());
    }).toThrow('useAuth must be used within an AuthProvider');

    consoleSpy.mockRestore();
  });

  it('debería proveer los valores del contexto de autenticación', async () => {
    const mockUnsubscribe = jest.fn();
    (onAuthStateChanged as jest.Mock).mockImplementation((auth, callback) => {
      callback(null);
      return mockUnsubscribe;
    });

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current).toHaveProperty('user');
      expect(result.current).toHaveProperty('userData');
      expect(result.current).toHaveProperty('loading');
      expect(result.current).toHaveProperty('login');
      expect(result.current).toHaveProperty('register');
      expect(result.current).toHaveProperty('logout');
    });
  });

  it('debería llamar a authService.login cuando se llama a login', async () => {
    const mockUnsubscribe = jest.fn();
    (onAuthStateChanged as jest.Mock).mockImplementation((auth, callback) => {
      callback(null);
      return mockUnsubscribe;
    });
    (authService.login as jest.Mock).mockResolvedValue(undefined);

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await result.current.login('test@example.com', 'password123');

    expect(authService.login).toHaveBeenCalledWith('test@example.com', 'password123');
  });

  it('debería llamar a authService.register cuando se llama a register', async () => {
    const mockUnsubscribe = jest.fn();
    (onAuthStateChanged as jest.Mock).mockImplementation((auth, callback) => {
      callback(null);
      return mockUnsubscribe;
    });
    (authService.register as jest.Mock).mockResolvedValue(undefined);

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await result.current.register('test@example.com', 'password123', 'Test User');

    expect(authService.register).toHaveBeenCalledWith('test@example.com', 'password123', 'Test User');
  });

  it('debería llamar a authService.logout cuando se llama a logout', async () => {
    const mockUnsubscribe = jest.fn();
    (onAuthStateChanged as jest.Mock).mockImplementation((auth, callback) => {
      callback(null);
      return mockUnsubscribe;
    });
    (authService.logout as jest.Mock).mockResolvedValue(undefined);

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await result.current.logout();

    expect(authService.logout).toHaveBeenCalled();
  });

  it('debería actualizar el estado del usuario cuando cambia el estado de autenticación', async () => {
    const mockUser = { uid: 'test-uid', email: 'test@example.com' };
    const mockUserData = {
      uid: 'test-uid',
      email: 'test@example.com',
      displayName: 'Test User',
      createdAt: new Date(),
    };

    let authCallback: any;
    (onAuthStateChanged as jest.Mock).mockImplementation((auth, callback) => {
      authCallback = callback;
      callback(null);
      return jest.fn();
    });
    (authService.getUserData as jest.Mock).mockResolvedValue(mockUserData);

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // Simulate auth state change
    await act(async () => {
      authCallback(mockUser);
    });

    await waitFor(() => {
      expect(result.current.user).toEqual(mockUser);
      expect(result.current.userData).toEqual(mockUserData);
    });
  });

  it('debería manejar errores en el login', async () => {
    const mockUnsubscribe = jest.fn();
    (onAuthStateChanged as jest.Mock).mockImplementation((auth, callback) => {
      callback(null);
      return mockUnsubscribe;
    });
    (authService.login as jest.Mock).mockRejectedValue(new Error('Login failed'));

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await expect(result.current.login('test@example.com', 'wrongpassword')).rejects.toThrow('Login failed');
  });
});
