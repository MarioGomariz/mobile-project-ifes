import { authService } from '../services/authService';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut,
  updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';

// Mock Firebase modules
jest.mock('firebase/auth');
jest.mock('firebase/firestore');
jest.mock('../config/firebase', () => ({
  auth: {},
  db: {},
}));

describe('Servicio de Autenticación', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('registro', () => {
    it('debería registrar un nuevo usuario exitosamente', async () => {
      const mockUser = {
        uid: 'test-uid',
        email: 'test@example.com',
      };

      (createUserWithEmailAndPassword as jest.Mock).mockResolvedValue({
        user: mockUser,
      });
      (updateProfile as jest.Mock).mockResolvedValue(undefined);
      (setDoc as jest.Mock).mockResolvedValue(undefined);

      const result = await authService.register('test@example.com', 'password123', 'Test User');

      expect(createUserWithEmailAndPassword).toHaveBeenCalledWith(
        expect.anything(),
        'test@example.com',
        'password123'
      );
      expect(updateProfile).toHaveBeenCalledWith(mockUser, { displayName: 'Test User' });
      expect(setDoc).toHaveBeenCalled();
      expect(result).toEqual(mockUser);
    });

    it('debería lanzar un error si el registro falla', async () => {
      (createUserWithEmailAndPassword as jest.Mock).mockRejectedValue(
        new Error('Email already in use')
      );

      await expect(
        authService.register('test@example.com', 'password123', 'Test User')
      ).rejects.toThrow('Email already in use');
    });
  });

  describe('inicio de sesión', () => {
    it('debería iniciar sesión de un usuario exitosamente', async () => {
      const mockUser = {
        uid: 'test-uid',
        email: 'test@example.com',
      };

      (signInWithEmailAndPassword as jest.Mock).mockResolvedValue({
        user: mockUser,
      });

      const result = await authService.login('test@example.com', 'password123');

      expect(signInWithEmailAndPassword).toHaveBeenCalledWith(
        expect.anything(),
        'test@example.com',
        'password123'
      );
      expect(result).toEqual(mockUser);
    });

    it('debería lanzar un error si el inicio de sesión falla', async () => {
      (signInWithEmailAndPassword as jest.Mock).mockRejectedValue(
        new Error('Invalid credentials')
      );

      await expect(
        authService.login('test@example.com', 'wrongpassword')
      ).rejects.toThrow('Invalid credentials');
    });
  });

  describe('cierre de sesión', () => {
    it('debería cerrar sesión exitosamente', async () => {
      (signOut as jest.Mock).mockResolvedValue(undefined);

      await authService.logout();

      expect(signOut).toHaveBeenCalledWith(expect.anything());
    });

    it('debería lanzar un error si el cierre de sesión falla', async () => {
      (signOut as jest.Mock).mockRejectedValue(new Error('Logout failed'));

      await expect(authService.logout()).rejects.toThrow('Logout failed');
    });
  });

  describe('obtener datos de usuario', () => {
    it('debería obtener datos de usuario exitosamente', async () => {
      const mockUserData = {
        uid: 'test-uid',
        email: 'test@example.com',
        displayName: 'Test User',
        createdAt: new Date(),
      };

      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => true,
        data: () => mockUserData,
      });

      const result = await authService.getUserData('test-uid');

      expect(getDoc).toHaveBeenCalled();
      expect(result).toEqual(mockUserData);
    });

    it('debería retornar null si los datos de usuario no existen', async () => {
      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => false,
      });

      const result = await authService.getUserData('test-uid');

      expect(result).toBeNull();
    });

    it('debería lanzar un error si falla al obtener datos de usuario', async () => {
      (getDoc as jest.Mock).mockRejectedValue(new Error('Firestore error'));

      await expect(authService.getUserData('test-uid')).rejects.toThrow('Firestore error');
    });
  });

  describe('obtener usuario actual', () => {
    it('debería retornar el usuario actual', () => {
      const mockAuth = require('../config/firebase').auth;
      mockAuth.currentUser = { uid: 'test-uid', email: 'test@example.com' };

      const result = authService.getCurrentUser();

      expect(result).toEqual({ uid: 'test-uid', email: 'test@example.com' });
    });

    it('debería retornar null si no hay usuario con sesión iniciada', () => {
      const mockAuth = require('../config/firebase').auth;
      mockAuth.currentUser = null;

      const result = authService.getCurrentUser();

      expect(result).toBeNull();
    });
  });
});
