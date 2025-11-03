# Arquitectura del Chatbot de Agenda Médica

Este proyecto implementa un chatbot de WhatsApp para agendar citas médicas usando Node.js, Express, Twilio (webhooks) y Firebase Firestore.

## Componentes

- `src/index.js`: servidor HTTP, endpoint `/whatsapp` y flujo conversacional.
- `src/services/citasService.js`: lógica de negocio para citas (crear, listar, cancelar, disponibilidad).
- `src/config/firebase.js`: inicialización de Firebase Admin y acceso a Firestore.
- `src/controllers/` y `src/routes/`: estructura base para modularizar endpoints (opcional).

## Flujo Conversacional

Flujo guiado: Fecha → Hora → Nombre → Motivo

- Comando `reservar` o opción `1` del menú inicia el flujo.
- Se muestran fechas válidas dentro de `RANGO_DIAS` (por defecto, 30).
- Se listan horas disponibles por fecha; las horas ocupadas se bloquean.
- Se solicita nombre y motivo, luego se confirma la cita.
- Comandos de navegación: `atrás` (retrocede), `cancelar` (sale del flujo).

Comando directo:

- `cita Nombre | Fecha(YYYY-MM-DD) | Hora | Motivo`
- Crea la cita si la fecha está en rango y la hora está disponible.

## Datos y Validaciones

- Firestore colección `citas`: campos `id`, `nombre`, `fecha`, `hora`, `motivo`, `telefono`, `creadaEn`.
- `normalizarFecha`: trata `YYYY-MM-DD` como fecha local sin desfasaje de zona horaria.
- `validarRangoDias`: compara fechas en hora local para evitar desplazamientos.
- Unicidad: transacción asegura que no existan dos citas con la misma `fecha`+`hora`.

## Menú Principal

- 1️⃣ Citas 🗓️ — Reservar cita guiada
- 2️⃣ Mis Citas 📄 — Ver mis citas
- 3️⃣ Contacto 📞 — Teléfono y dirección
- 4️⃣ Ayuda ❓ — Preguntas frecuentes

## Dependencias clave

- Node.js + Express
- Twilio SDK (para TwiML; el webhook responde con XML)
- Firebase Admin SDK (Firestore)