# API de Comandos del Chatbot

El chatbot interpreta texto en WhatsApp y responde con TwiML.

## Menú
- `menu` | `hola` → muestra el menú principal.
  - 1️⃣ Citas 🗓️ — Reservar cita guiada
  - 2️⃣ Mis Citas 📄 — Ver mis citas
  - 3️⃣ Contacto 📞 — Teléfono y dirección
  - 4️⃣ Ayuda ❓ — Preguntas frecuentes

## Reserva guiada
- `reservar` → inicia el flujo.
- Paso Fecha: responde con número o `YYYY-MM-DD`.
- Paso Hora: responde con número o `HH:MM` (de la lista disponible).
- Paso Nombre: texto libre.
- Paso Motivo: texto libre.
- Navegación: `atrás` (retrocede), `cancelar` (termina el flujo).

## Comando directo de cita
- Formato: `cita Nombre | Fecha(YYYY-MM-DD) | Hora | Motivo`
- Ejemplo: `cita Juan | 2025-11-05 | 08:00 | Consulta general`

## Listado y cancelación
- `listar` → muestra tus citas (filtradas por tu número de WhatsApp).
- `cancelar <ID>` | `eliminar <ID>` → cancela una cita propia.

## Respuestas y errores comunes
- `❌ No puedes reservar fuera del rango de N días` → ajusta `RANGO_DIAS`.
- `❌ Hora inválida` → usa una hora disponible.
- `❌ La hora ya no está disponible` → otro usuario tomó la hora.
- `❌ No autorizado` → intentaste cancelar una cita que no pertenece a tu número.