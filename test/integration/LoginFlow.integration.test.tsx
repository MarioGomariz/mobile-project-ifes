import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import Login from '../../app/login';
import { AuthProvider } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import { onAuthStateChanged } from 'firebase/auth';

// Mock solo las dependencias externas (Firebase, Router)
jest.mock('firebase/auth');
jest.mock('firebase/firestore');
jest.mock('../../config/firebase', () => ({
  auth: {},
  db: {},
}));

// Mock authService
jest.mock('../../services/authService', () => ({
  authService: {
    login: jest.fn(),
    register: jest.fn(),
    logout: jest.fn(),
    getUserData: jest.fn(),
    getCurrentUser: jest.fn(),
  },
}));

// Mock expo-router
const mockReplace = jest.fn();
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: jest.fn(),
  }),
}));

describe('Prueba de Integración - Flujo Completo de Login', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Alert.alert = jest.fn();
  });

  it('debería completar el flujo de login exitosamente desde el formulario hasta la navegación', async () => {
    // Configurar el mock de Firebase auth state
    const mockUser = {
      uid: 'test-uid-123',
      email: 'usuario@test.com',
      displayName: 'Usuario Test',
    };

    const mockUserData = {
      uid: 'test-uid-123',
      email: 'usuario@test.com',
      displayName: 'Usuario Test',
      createdAt: new Date(),
    };

    // Mock de onAuthStateChanged para simular el estado de autenticación
    let authCallback: any;
    (onAuthStateChanged as jest.Mock).mockImplementation((auth, callback) => {
      authCallback = callback;
      // Inicialmente sin usuario
      callback(null);
      return jest.fn(); // unsubscribe function
    });

    // Mock del servicio de autenticación
    (authService.login as jest.Mock).mockImplementation(async (email, password) => {
      // Simular login exitoso
      if (email === 'usuario@test.com' && password === 'password123') {
        // Simular cambio de estado de autenticación
        setTimeout(() => authCallback(mockUser), 0);
        return mockUser;
      }
      throw new Error('Credenciales inválidas');
    });

    (authService.getUserData as jest.Mock).mockResolvedValue(mockUserData);

    // Renderizar el componente Login dentro del AuthProvider (integración real)
    const { getByPlaceholderText, getByText } = render(
      <AuthProvider>
        <Login />
      </AuthProvider>
    );

    // PASO 1: Verificar que el formulario se renderiza
    expect(getByText('FoodApp')).toBeTruthy();
    expect(getByText('Bienvenido')).toBeTruthy();

    // PASO 2: Usuario ingresa sus credenciales
    const emailInput = getByPlaceholderText('Email');
    const passwordInput = getByPlaceholderText('Contraseña');
    
    fireEvent.changeText(emailInput, 'usuario@test.com');
    fireEvent.changeText(passwordInput, 'password123');

    // Verificar que los campos se actualizaron
    expect(emailInput.props.value).toBe('usuario@test.com');
    expect(passwordInput.props.value).toBe('password123');

    // PASO 3: Usuario presiona el botón de login
    const loginButton = getByText('Iniciar Sesión');
    fireEvent.press(loginButton);

    // PASO 4: Verificar que se llamó al servicio de autenticación
    await waitFor(() => {
      expect(authService.login).toHaveBeenCalledWith('usuario@test.com', 'password123');
    });

    // PASO 5: Verificar que se obtuvo la información del usuario
    await waitFor(() => {
      expect(authService.getUserData).toHaveBeenCalledWith('test-uid-123');
    });

    // PASO 6: Verificar que se navegó a la pantalla home
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/home');
    });

    // PASO 7: Verificar que NO se mostró ningún error
    expect(Alert.alert).not.toHaveBeenCalledWith(
      expect.stringContaining('Error'),
      expect.anything()
    );
  });

  it('debería manejar errores de login y mostrar mensaje al usuario', async () => {
    // Mock de onAuthStateChanged
    (onAuthStateChanged as jest.Mock).mockImplementation((auth, callback) => {
      callback(null);
      return jest.fn();
    });

    // Mock del servicio que falla
    (authService.login as jest.Mock).mockRejectedValue(
      new Error('Credenciales inválidas')
    );

    const { getByPlaceholderText, getByText } = render(
      <AuthProvider>
        <Login />
      </AuthProvider>
    );

    // Usuario ingresa credenciales incorrectas
    const emailInput = getByPlaceholderText('Email');
    const passwordInput = getByPlaceholderText('Contraseña');
    
    fireEvent.changeText(emailInput, 'usuario@test.com');
    fireEvent.changeText(passwordInput, 'passwordIncorrecta');

    const loginButton = getByText('Iniciar Sesión');
    fireEvent.press(loginButton);

    // Verificar que se intentó el login
    await waitFor(() => {
      expect(authService.login).toHaveBeenCalledWith('usuario@test.com', 'passwordIncorrecta');
    });

    // Verificar que se mostró el error al usuario
    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Credenciales inválidas.',
        'Verifica tu email y contraseña.'
      );
    });

    // Verificar que NO se navegó a home
    expect(mockReplace).not.toHaveBeenCalledWith('/home');
  });

  it('debería validar campos vacíos antes de intentar el login', async () => {
    (onAuthStateChanged as jest.Mock).mockImplementation((auth, callback) => {
      callback(null);
      return jest.fn();
    });

    const { getByText } = render(
      <AuthProvider>
        <Login />
      </AuthProvider>
    );

    // Usuario intenta hacer login sin llenar campos
    const loginButton = getByText('Iniciar Sesión');
    fireEvent.press(loginButton);

    // Verificar que se muestra error de validación
    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Error', 'Por favor completa todos los campos');
    });

    // Verificar que NO se llamó al servicio
    expect(authService.login).not.toHaveBeenCalled();

    // Verificar que NO se navegó
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('debería mostrar estado de carga durante el proceso de login', async () => {
    (onAuthStateChanged as jest.Mock).mockImplementation((auth, callback) => {
      callback(null);
      return jest.fn();
    });

    // Mock que tarda un poco en responder
    (authService.login as jest.Mock).mockImplementation(
      () => new Promise(resolve => setTimeout(() => resolve({ uid: 'test' }), 100))
    );

    const { getByPlaceholderText, getByText, queryByText } = render(
      <AuthProvider>
        <Login />
      </AuthProvider>
    );

    fireEvent.changeText(getByPlaceholderText('Email'), 'usuario@test.com');
    fireEvent.changeText(getByPlaceholderText('Contraseña'), 'password123');

    const loginButton = getByText('Iniciar Sesión');
    fireEvent.press(loginButton);

    // Verificar que se muestra el texto de carga
    await waitFor(() => {
      expect(queryByText('Iniciando sesión...')).toBeTruthy();
    });

    // Esperar a que termine el login
    await waitFor(() => {
      expect(queryByText('Iniciar Sesión')).toBeTruthy();
    }, { timeout: 3000 });
  });
});
