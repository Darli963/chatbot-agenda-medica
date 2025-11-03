# Configuración de Twilio WhatsApp

Esta guía te ayuda a conectar Twilio con el chatbot mediante webhooks.

## Opciones de WhatsApp en Twilio
- Sandbox de WhatsApp
- Número de WhatsApp habilitado
- Messaging Service (recomendado si gestionas múltiples números)

## Webhook
- URL: `https://<tu-subdominio>.ngrok-free.dev/whatsapp`
- Método: `POST`
- Contenido: Twilio envía `application/x-www-form-urlencoded`

### Dónde configurar
- Número de WhatsApp directo: **A Message Comes In**
- Messaging Service: **Inbound Settings → Request URL**
- Sandbox: **When a message comes in** (activa enviando `join XXXXX` desde tu teléfono)

## Pruebas recomendadas
1. Envía `menu` o `hola` desde tu WhatsApp.
2. Envía `reservar` y sigue el flujo.
3. Prueba el comando directo:
   `cita Nombre | 2025-11-05 | 08:00 | Motivo`

## Diagnóstico de errores
- Twilio Console → Messaging → Logs
- Revisa códigos comunes:
  - `11200`: HTTP retrieval failure (tu URL pública no responde correctamente)
  - `404`: ruta incorrecta (asegúrate de `/whatsapp`)
  - `6301x/6302x`: errores específicos de WhatsApp
- Verifica que el número emisor sea el correcto (si usas Messaging Service con sender pool).
- Considera la ventana de 24 horas de mensajería (las respuestas del bot ante mensajes entrantes están permitidas).

## Notas
- Los mensajes del bot se generan con TwiML (`<Response><Message>...`).
- No se requiere usar la REST API de Twilio para responder; el webhook es suficiente.