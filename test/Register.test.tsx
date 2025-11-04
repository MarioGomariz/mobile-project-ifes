import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import Register from '../app/register';
import { useAuth } from '../context/AuthContext';

// Mock useAuth hook
jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

// Mock expo-router
const mockBack = jest.fn();
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({
    back: mockBack,
    replace: mockReplace,
  }),
}));

describe('Componente Register', () => {
  const mockRegister = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({
      register: mockRegister,
      user: null,
      userData: null,
      loading: false,
    });
  });

  it('debería renderizar el formulario de registro correctamente', () => {
    const { getByPlaceholderText, getByText } = render(<Register />);

    expect(getByText('🍕 FoodApp')).toBeTruthy();
    expect(getByText('Crear Cuenta')).toBeTruthy();
    expect(getByPlaceholderText('Nombre completo')).toBeTruthy();
    expect(getByPlaceholderText('Email')).toBeTruthy();
    expect(getByPlaceholderText('Contraseña')).toBeTruthy();
    expect(getByPlaceholderText('Confirmar contraseña')).toBeTruthy();
    expect(getByText('Registrarse')).toBeTruthy();
  });

  it('debería actualizar todos los campos de entrada', () => {
    const { getByPlaceholderText } = render(<Register />);

    const nameInput = getByPlaceholderText('Nombre completo');
    const emailInput = getByPlaceholderText('Email');
    const passwordInput = getByPlaceholderText('Contraseña');
    const confirmPasswordInput = getByPlaceholderText('Confirmar contraseña');

    fireEvent.changeText(nameInput, 'Test User');
    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(passwordInput, 'password123');
    fireEvent.changeText(confirmPasswordInput, 'password123');

    expect(nameInput.props.value).toBe('Test User');
    expect(emailInput.props.value).toBe('test@example.com');
    expect(passwordInput.props.value).toBe('password123');
    expect(confirmPasswordInput.props.value).toBe('password123');
  });

  it('debería mostrar alerta de error cuando los campos están vacíos', async () => {
    const { getByText } = render(<Register />);

    const registerButton = getByText('Registrarse');
    fireEvent.press(registerButton);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Error', 'Por favor completa todos los campos');
    });
  });

  it('debería mostrar alerta de error cuando las contraseñas no coinciden', async () => {
    const { getByPlaceholderText, getByText } = render(<Register />);

    fireEvent.changeText(getByPlaceholderText('Nombre completo'), 'Test User');
    fireEvent.changeText(getByPlaceholderText('Email'), 'test@example.com');
    fireEvent.changeText(getByPlaceholderText('Contraseña'), 'password123');
    fireEvent.changeText(getByPlaceholderText('Confirmar contraseña'), 'password456');

    const registerButton = getByText('Registrarse');
    fireEvent.press(registerButton);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Error', 'Las contraseñas no coinciden');
    });
  });

  it('debería mostrar alerta de error cuando la contraseña es muy corta', async () => {
    const { getByPlaceholderText, getByText } = render(<Register />);

    fireEvent.changeText(getByPlaceholderText('Nombre completo'), 'Test User');
    fireEvent.changeText(getByPlaceholderText('Email'), 'test@example.com');
    fireEvent.changeText(getByPlaceholderText('Contraseña'), '12345');
    fireEvent.changeText(getByPlaceholderText('Confirmar contraseña'), '12345');

    const registerButton = getByText('Registrarse');
    fireEvent.press(registerButton);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Error', 'La contraseña debe tener al menos 6 caracteres');
    });
  });

  it('debería llamar a la función register con datos correctos', async () => {
    mockRegister.mockResolvedValue(undefined);
    const { getByPlaceholderText, getByText } = render(<Register />);

    fireEvent.changeText(getByPlaceholderText('Nombre completo'), 'Test User');
    fireEvent.changeText(getByPlaceholderText('Email'), 'test@example.com');
    fireEvent.changeText(getByPlaceholderText('Contraseña'), 'password123');
    fireEvent.changeText(getByPlaceholderText('Confirmar contraseña'), 'password123');

    const registerButton = getByText('Registrarse');
    fireEvent.press(registerButton);

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith('test@example.com', 'password123', 'Test User');
      expect(Alert.alert).toHaveBeenCalledWith(
        'Éxito',
        'Cuenta creada exitosamente',
        expect.any(Array)
      );
    });
  });

  it('debería mostrar alerta de error cuando el registro falla', async () => {
    mockRegister.mockRejectedValue(new Error('Email already in use'));
    const { getByPlaceholderText, getByText } = render(<Register />);

    fireEvent.changeText(getByPlaceholderText('Nombre completo'), 'Test User');
    fireEvent.changeText(getByPlaceholderText('Email'), 'test@example.com');
    fireEvent.changeText(getByPlaceholderText('Contraseña'), 'password123');
    fireEvent.changeText(getByPlaceholderText('Confirmar contraseña'), 'password123');

    const registerButton = getByText('Registrarse');
    fireEvent.press(registerButton);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Error',
        'No se pudo crear la cuenta. Verifica que el email no esté en uso.'
      );
    });
  });

  it('debería navegar hacia atrás al hacer clic en el enlace de login', () => {
    const { getByText } = render(<Register />);

    const loginLink = getByText(/Ya tienes cuenta/);
    fireEvent.press(loginLink);

    expect(mockBack).toHaveBeenCalled();
  });

  it('debería deshabilitar el botón y mostrar texto de carga mientras se registra', async () => {
    mockRegister.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));
    const { getByPlaceholderText, getByText, queryByText } = render(<Register />);

    fireEvent.changeText(getByPlaceholderText('Nombre completo'), 'Test User');
    fireEvent.changeText(getByPlaceholderText('Email'), 'test@example.com');
    fireEvent.changeText(getByPlaceholderText('Contraseña'), 'password123');
    fireEvent.changeText(getByPlaceholderText('Confirmar contraseña'), 'password123');

    const registerButton = getByText('Registrarse');
    fireEvent.press(registerButton);

    await waitFor(() => {
      expect(queryByText('Creando cuenta...')).toBeTruthy();
    });
  });
});
