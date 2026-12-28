# Sopa de Letras (React Native + Expo)

Juego móvil de **sopa de letras en español** construido con React Native, Expo (SDK 58) y TypeScript.

## Características

- **Dos modos de juego:** **Relajado** (sin límite de tiempo) y **Contrarreloj** (temporizador, rachas, combos y puntaje).
- **6 categorías en español:** Animales, Comida, Países, Deportes, Tecnología y Naturaleza (con soporte para la letra `Ñ`).
- **3 dificultades:** Fácil (`8×8`), Medio (`10×10`) y Difícil (`12×12` en las 8 direcciones).
- **Tablero interactivo:** Selección deslizando el dedo con resaltado vectorial (`react-native-svg`), vista previa de letras y pistas animadas.
- **Sonidos y vibración:** 6 efectos `.wav` propios con `expo-audio` y respuesta háptica con `expo-haptics` (activables/silenciables desde la app).
- **Récords locales:** Guardado automático en el dispositivo con `@react-native-async-storage/async-storage`.

## Cómo generar el `.apk` (Android)

Este repositorio ya incluye [`eas.json`](eas.json) configurado con el perfil `preview` para generar un **`.apk` instalable**.

### Opción 1: Desde [expo.dev](https://expo.dev) (sin instalar nada en tu PC)
1. Crea una cuenta gratuita en [expo.dev](https://expo.dev).
2. En tu panel, crea un proyecto nuevo y conecta este repositorio de GitHub.
3. Ve a **Builds** → **Trigger a build**:
   - Plataforma: **Android**
   - Perfil: **`preview`**
4. Al terminar la compilación, descarga e instala el `.apk` directamente en tu celular Android.

### Opción 2: Desde tu computador con EAS CLI
```bash
npm install
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```

## Cómo probar en desarrollo (Expo Go)

```bash
npm install
npm start
```
Escanea el código QR con la app **Expo Go** en Android o iOS.
