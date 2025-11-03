# 🤖 Chatbot Agenda Médica

Este proyecto implementa un **chatbot para WhatsApp** utilizando **Twilio** y una base de datos **Firebase Firestore**.  
El bot permite crear y listar citas médicas de forma sencilla, enviando mensajes desde WhatsApp.  

Forma parte del curso **Sistemas de Gestión de Base de Datos (SGBD)** y cumple los requerimientos del docente.

---

## 🏥 Funcionalidades principales

1. **Programación de horarios de atención**
2. **Creación de citas** por nombre, fecha y motivo
3. **Notificación automática al cliente** cuando la cita se crea
4. **Listado de citas confirmadas** desde WhatsApp
5. (Opcional) Integración futura con IA para respuestas más naturales

---

## ⚙️ Tecnologías utilizadas

- **Node.js** – Servidor backend
- **Express** – Framework web
- **Twilio API** – Comunicación con WhatsApp
- **Firebase Firestore** – Base de datos en la nube
- **Ngrok** – Exposición del servidor local a Internet
- **dotenv** – Manejo de variables de entorno

---

## 🚀 Instalación y configuración

npm install

##Agrega tus credenciales de Twilio:

TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxxxxxxxx
TWILIO_PHONE_NUMBER=whatsapp:+14155238886

node src/index.js
ngrok http 3000
Copia la URL pública generada por ngrok, por ejemplo:
https://caroyln-muskiest-dispersedly.ngrok-free.app
