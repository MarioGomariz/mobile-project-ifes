import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import Login from '../app/login';
import { useAuth } from '../context/AuthContext';

// Mock useAuth hook
jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

// Mock expo-router
const mockPush = jest.fn();
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
}));

describe('Componente Login', () => {
  const mockLogin = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({
      login: mockLogin,
      user: null,
      userData: null,
      loading: false,
    });
  });

  it('debería renderizar el formulario de login correctamente', () => {
    const { getByPlaceholderText, getByText } = render(<Login />);

    expect(getByText('FoodApp')).toBeTruthy();
    expect(getByText('Bienvenido')).toBeTruthy();
    expect(getByPlaceholderText('Email')).toBeTruthy();
    expect(getByPlaceholderText('Contraseña')).toBeTruthy();
    expect(getByText('Iniciar Sesión')).toBeTruthy();
  });

  it('debería actualizar los campos de email y contraseña', () => {
    const { getByPlaceholderText } = render(<Login />);

    const emailInput = getByPlaceholderText('Email');
    const passwordInput = getByPlaceholderText('Contraseña');

    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(passwordInput, 'password123');

    expect(emailInput.props.value).toBe('test@example.com');
    expect(passwordInput.props.value).toBe('password123');
  });

  it('debería mostrar alerta de error cuando los campos están vacíos', async () => {
    const { getByText } = render(<Login />);

    const loginButton = getByText('Iniciar Sesión');
    fireEvent.press(loginButton);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Error', 'Por favor completa todos los campos');
    });
  });

  it('debería llamar a la función login con credenciales correctas', async () => {
    mockLogin.mockResolvedValue(undefined);
    const { getByPlaceholderText, getByText } = render(<Login />);

    const emailInput = getByPlaceholderText('Email');
    const passwordInput = getByPlaceholderText('Contraseña');
    const loginButton = getByText('Iniciar Sesión');

    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(passwordInput, 'password123');
    fireEvent.press(loginButton);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('test@example.com', 'password123');
      expect(mockReplace).toHaveBeenCalledWith('/home');
    });
  });

  it('debería mostrar alerta de error cuando el login falla', async () => {
    mockLogin.mockRejectedValue(new Error('Invalid credentials'));
    const { getByPlaceholderText, getByText } = render(<Login />);

    const emailInput = getByPlaceholderText('Email');
    const passwordInput = getByPlaceholderText('Contraseña');
    const loginButton = getByText('Iniciar Sesión');

    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(passwordInput, 'wrongpassword');
    fireEvent.press(loginButton);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Credenciales inválidas.',
        'Verifica tu email y contraseña.'
      );
    });
  });

  it('debería navegar a la pantalla de registro al hacer clic en el enlace de registro', () => {
    const { getByText } = render(<Login />);

    const registerLink = getByText('¿No tienes cuenta? Regístrate');
    fireEvent.press(registerLink);

    expect(mockPush).toHaveBeenCalledWith('/register');
  });

  it('debería deshabilitar el botón y mostrar texto de carga mientras inicia sesión', async () => {
    mockLogin.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));
    const { getByPlaceholderText, getByText, queryByText } = render(<Login />);

    const emailInput = getByPlaceholderText('Email');
    const passwordInput = getByPlaceholderText('Contraseña');
    const loginButton = getByText('Iniciar Sesión');

    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(passwordInput, 'password123');
    fireEvent.press(loginButton);

    await waitFor(() => {
      expect(queryByText('Iniciando sesión...')).toBeTruthy();
    });
  });
});
