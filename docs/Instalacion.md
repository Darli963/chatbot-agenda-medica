# Instalación y Configuración

## Requisitos
- Node.js 18+ (recomendado 20+)
- Cuenta de Firebase (Firestore)
- Cuenta de Twilio con WhatsApp (Sandbox, número directo o Messaging Service)

## Pasos
1. Clona el repositorio y entra al proyecto:
   ```bash
   git clone <repo-url>
   cd chatbot-agenda-medica
   ```
2. Instala dependencias:
   ```bash
   npm install
   ```
3. Configura Firebase Admin:
   - Coloca tu archivo de credenciales en `src/config/serviceAccountKey.json`.
   - Este archivo se carga automáticamente por `src/config/firebase.js`.
4. Variables de entorno (`.env`):
   ```env
   PORT=3000
   RANGO_DIAS=30
   # Opcional: fija la fecha “de hoy” del bot para pruebas
   BOT_TODAY=2025-11-03
   ```
5. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```
6. Pruebas locales rápidas con `curl`:
   ```bash
   # Menú
   curl -X POST http://localhost:3000/whatsapp -d 'Body=menu' -d 'From=whatsapp:+51999999999'
   # Reservar (flujo guiado)
   curl -X POST http://localhost:3000/whatsapp -d 'Body=reservar' -d 'From=whatsapp:+51999999999'
   # Cita directa
   curl -X POST http://localhost:3000/whatsapp -d 'Body=cita Juan | 2025-11-05 | 08:00 | Consulta' -d 'From=whatsapp:+51999999999'
   ```

## Exposición pública (Twilio)
- Usa `ngrok` o un túnel similar para exponer `localhost`:
  ```bash
  ngrok config add-authtoken <TU_AUTHTOKEN>
  ngrok http 3000
  ```
- Configura el webhook en Twilio con tu URL pública:
  - `https://<tu-subdominio>.ngrok-free.dev/whatsapp` (método POST)
  - Número de WhatsApp directo: “A Message Comes In”
  - Messaging Service: “Inbound Settings → Request URL”
  - Sandbox: “When a message comes in” (antes envía `join XXXXX`)

## Notas
- El formato de fecha debe ser `YYYY-MM-DD`.
- La hora debe ser `HH:MM` en una de las horas disponibles.
- Si estás dentro del flujo guiado, `atrás` y `cancelar` te ayudan a navegar.