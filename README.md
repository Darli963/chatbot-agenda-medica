# 🤖 Chatbot Agenda Médica

Chatbot de WhatsApp para agendar citas médicas usando **Node.js**, **Express**, **Twilio (webhooks)** y **Firebase Firestore**.

Forma parte del curso **Sistemas de Gestión de Base de Datos (SGBD)** y cumple los requerimientos del docente.

## Características
- Flujo guiado: Fecha → Hora → Nombre → Motivo, con `atrás` y `cancelar`.
- Comando directo: `cita Nombre | Fecha(YYYY-MM-DD) | Hora | Motivo`.
- Bloqueo automático de horas reservadas por fecha.
- Menú claro y comandos rápidos.

## Requisitos
- Node.js 18+
- Firebase (Firestore) y credenciales de Admin en `src/config/serviceAccountKey.json`.
- Cuenta de Twilio con WhatsApp (Sandbox o número) para pruebas desde WhatsApp.

## Instalación
1. Instala dependencias:
   ```bash
   npm install
   ```
2. Configura `.env` (opcional):
   ```env
   PORT=3000
   RANGO_DIAS=30
   BOT_TODAY=2025-11-03
   ```
3. Ejecuta en desarrollo:
   ```bash
   npm run dev
   ```
4. (Opcional) Credenciales de Twilio para envío saliente:
   ```env
   TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxx
   TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxxxxxxxx
   TWILIO_PHONE_NUMBER=whatsapp:+14155238886
   ```

## Pruebas rápidas (local)
```bash
# Menú
curl -X POST http://localhost:3000/whatsapp -d 'Body=menu' -d 'From=whatsapp:+51999999999'
# Reservar
curl -X POST http://localhost:3000/whatsapp -d 'Body=reservar' -d 'From=whatsapp:+51999999999'
# Cita directa
curl -X POST http://localhost:3000/whatsapp -d 'Body=cita Juan | 2025-11-05 | 08:00 | Consulta' -d 'From=whatsapp:+51999999999'
```

## Twilio WhatsApp (webhook)
- Expón `localhost` con `ngrok` y usa la URL: `https://<tu-subdominio>.ngrok-free.dev/whatsapp` (POST).
- Configura en Twilio:
  - Número directo: “A Message Comes In”.
  - Messaging Service: “Inbound Settings → Request URL”.
  - Sandbox: “When a message comes in” (envía `join XXXXX` antes).

## Documentación adicional
- `docs/Arquitectura.md`
- `docs/Instalacion.md`
- `docs/Twilio-WhatsApp.md`
- `docs/API-Comandos.md`

## Scripts
- `npm run dev`: desarrollo con nodemon.
- `npm start`: ejecuta el servidor.

## Autor
Darli Manuel Medina Sixce
