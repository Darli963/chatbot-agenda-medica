import express from "express";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import twilio from "twilio";
import { crearCita, obtenerCitas, actualizarCita, eliminarCita } from "./services/citasService.js";
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware para parsear application/x-www-form-urlencoded (Twilio envía así)
app.use(bodyParser.urlencoded({ extended: false }));

// Endpoint para recibir mensajes de WhatsApp
app.post("/whatsapp", async (req, res) => {
  const twiml = new twilio.twiml.MessagingResponse();

  const incomingMsg = req.body.Body?.trim().toLowerCase();
  const from = req.body.From;

  console.log(`Mensaje recibido de ${from}: ${incomingMsg}`);

  try {
    if (incomingMsg.startsWith("cita ")) {
      // Formato esperado: "cita Nombre | Fecha | Motivo"
      const parts = incomingMsg.slice(5).split("|").map(p => p.trim());
      if (parts.length === 3) {
        const [nombre, fecha, motivo] = parts;
        const cita = await crearCita({ nombre, fecha, motivo });
        twiml.message(`✅ Cita creada:\nID: ${cita.id}\nNombre: ${nombre}\nFecha: ${fecha}\nMotivo: ${motivo}`);
      } else {
        twiml.message("❌ Formato incorrecto. Usa: cita Nombre | Fecha | Motivo");
      }
    } else if (incomingMsg === "listar") {
      const citas = await obtenerCitas();
      if (citas.length === 0) {
        twiml.message("No hay citas registradas.");
      } else {
        let msg = "📄 Citas registradas:\n";
        citas.forEach(c => {
          msg += `\nID: ${c.id}\nNombre: ${c.nombre}\nFecha: ${c.fecha}\nMotivo: ${c.motivo}\n---`;
        });
        twiml.message(msg);
      }
    } else {
      twiml.message("Hola 👋! Envía:\n- 'cita Nombre | Fecha | Motivo' para crear una cita\n- 'listar' para ver todas las citas");
    }
  } catch (error) {
    console.error(error);
    twiml.message("❌ Ocurrió un error al procesar tu solicitud.");
  }

  res.writeHead(200, { "Content-Type": "text/xml" });
  res.end(twiml.toString());
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en puerto ${PORT}`);
});
