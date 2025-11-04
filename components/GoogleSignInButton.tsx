import * as React from 'react';
import { Button, Alert } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import * as Google from 'expo-auth-session/providers/google';
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { auth } from '../config/firebase';

WebBrowser.maybeCompleteAuthSession();

const WEB_CLIENT_ID =
  '485123650455-dvs4cmpevpri6v8tu8205fkb0qip8onh.apps.googleusercontent.com';

const ANDROID_CLIENT_ID =
  '485123650455-h9okumqbmcqfbqvf8ab2iajmkmm1tcj5.apps.googleusercontent.com';

export default function GoogleSignInButton() {
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: WEB_CLIENT_ID,
    androidClientId: ANDROID_CLIENT_ID,
  });

  React.useEffect(() => {
    const handleSignIn = async () => {
      if (response?.type === 'success') {
        console.log('Success! Full response:', JSON.stringify(response, null, 2));
        
        const { id_token } = response.params;
        
        if (id_token) {
          try {
            const credential = GoogleAuthProvider.credential(id_token);
            await signInWithCredential(auth, credential);
            Alert.alert('✅ Éxito', 'Inicio de sesión exitoso');
          } catch (error) {
            console.error('Firebase error:', error);
            Alert.alert('Error', 'Error al autenticar con Firebase');
          }
        } else {
          console.log('No id_token in params:', response.params);
          Alert.alert('Error', 'No se recibió el ID token');
        }
      } else if (response?.type === 'error') {
        console.log('Error response:', JSON.stringify(response, null, 2));
        Alert.alert('Error', response.error?.message || 'Falló el inicio de sesión');
      } else if (response?.type === 'cancel') {
        console.log('User cancelled');
      }
    };
    
    handleSignIn();
  }, [response]);

  return (
    <Button
      title="Continuar con Google"
      disabled={!request}
      onPress={() => promptAsync()}
    />
  );
}
