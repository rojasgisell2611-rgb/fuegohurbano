# Guía de Configuración e Integraciones — Fuego Urbano

Esta aplicación incluye datos de demostración claramente identificados (nombre, dirección, horarios, menú y cupones). Todo se puede personalizar desde la pestaña **Admin**.

## 1. Firebase (Authentication, Firestore y Storage)
- La configuración del proyecto ya está conectada en `firebase-applet-config.json`.
- **Reglas de Firestore**: El archivo `firestore.rules` protege los datos personales (`orders` y `messages`) para que solo administradores autenticados y verificados puedan leerlos o gestionarlos.
- **Administradores adicionales**: En Firebase Console → Firestore → crea un documento en la colección `admins` cuyo ID sea el `UID` del usuario con `{ "email": "correo@ejemplo.com", "role": "admin" }`.
- **Firebase Storage (fotografías)**: Para habilitar la subida directa de fotos desde el panel Admin, activa Storage en Firebase Console y aplica las reglas de referencia incluidas en `storage.rules`.

## 2. Google Maps Platform
- Define la variable `VITE_GOOGLE_MAPS_API_KEY` en tu entorno o panel de secretos (sin exponerla en el código fuente).
- Restringe la clave por **HTTP Referrer** y limita las APIs habilitadas a **Maps JavaScript API**.
- Edita las coordenadas reales (`lat`, `lng`) y la dirección desde **Admin → Configuración**.

## 3. WhatsApp Business
- El botón flotante y el resumen de pedidos ya apuntan al número **`+593969112476`**.
- Puedes actualizar el número en cualquier momento desde **Admin → Configuración → WhatsApp**.
