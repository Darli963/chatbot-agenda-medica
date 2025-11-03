import express from "express";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import twilio from "twilio";
import { crearCita, obtenerCitas, obtenerHorasDisponibles, eliminarCitaPropia } from "./services/citasService.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const RANGO_DIAS = parseInt(process.env.RANGO_DIAS || "30", 10);

// Estado en memoria para flujo guiado por usuario
const guidedFlows = new Map(); // key: from, value: { step, fecha, hora, nombre, motivo, fechasList, horasList }

// Fecha "del bot": si existe BOT_TODAY en .env (YYYY-MM-DD), úsala; de lo contrario, usa la fecha actual
function getBotToday() {
  const override = process.env.BOT_TODAY;
  if (override && /\d{4}-\d{2}-\d{2}/.test(override)) return override;
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

// Middleware para parsear application/x-www-form-urlencoded (Twilio envía así)
app.use(bodyParser.urlencoded({ extended: false }));

// Endpoint para recibir mensajes de WhatsApp
app.post("/whatsapp", async (req, res) => {
  const twiml = new twilio.twiml.MessagingResponse();

  const rawMsg = req.body.Body?.trim() || "";
  const incomingMsg = rawMsg.toLowerCase();
  const from = req.body.From; // e.g., 'whatsapp:+51XXXXXXXX'

  console.log(`Mensaje recibido de ${from}: ${incomingMsg}`);

  try {
    // Flujo guiado en curso
    if (guidedFlows.has(from)) {
      const state = guidedFlows.get(from);
      const todayStr = getBotToday();
      const fechasValidas = listFechasDesde(todayStr, RANGO_DIAS);
      const isBack = incomingMsg === "atrás";
      const isCancel = incomingMsg === "cancelar";
      if (isCancel) {
        guidedFlows.delete(from);
        twiml.message("🚫 Flujo cancelado. Puedes escribir 'reservar' para comenzar de nuevo.");
        res.writeHead(200, { "Content-Type": "text/xml" });
        return res.end(twiml.toString());
      }

      if (state.step === "fecha") {
        if (isBack) {
          guidedFlows.delete(from);
          twiml.message(buildMenu(todayStr));
          res.writeHead(200, { "Content-Type": "text/xml" });
          return res.end(twiml.toString());
        } else {
          let selFecha = null;
          if (/^\d{4}-\d{2}-\d{2}$/.test(rawMsg.trim())) selFecha = rawMsg.trim();
          else if (/^\d+$/.test(incomingMsg)) {
            const idx = parseInt(incomingMsg, 10);
            if (idx >= 1 && idx <= fechasValidas.length) selFecha = fechasValidas[idx - 1];
          }
          if (!selFecha || !fechasValidas.includes(selFecha)) {
            let msg = "📅 Selecciona una fecha dentro de los próximos " + RANGO_DIAS + " días:\n";
            const preview = fechasValidas.slice(0, 10); // mostrar primeras 10
            msg += preview.map((f, i) => `${i + 1}. ${f}`).join("\n");
            msg += "\n\nEscribe el número o la fecha (YYYY-MM-DD).\nEscribe 'cancelar' para salir.";
            twiml.message(msg);
            res.writeHead(200, { "Content-Type": "text/xml" });
            return res.end(twiml.toString());
          }
          state.fecha = selFecha;
          // Obtener horas disponibles para la fecha
          try {
            const horas = await obtenerHorasDisponibles(state.fecha);
            if (horas.length === 0) {
              twiml.message("❌ No hay horas disponibles para esa fecha. Escribe 'atrás' para elegir otra fecha o 'cancelar' para salir.");
              res.writeHead(200, { "Content-Type": "text/xml" });
              return res.end(twiml.toString());
            }
            state.horasList = horas;
            state.step = "hora";
            twiml.message(
              "⏰ Horas disponibles:\n" +
                horas.map((h, i) => `${i + 1}. ${h}`).join("\n") +
                "\n\nEscribe el número o la hora (HH:MM).\nEscribe 'atrás' para regresar o 'cancelar' para salir."
            );
            guidedFlows.set(from, state);
            res.writeHead(200, { "Content-Type": "text/xml" });
            return res.end(twiml.toString());
          } catch (_) {
            twiml.message("❌ Fecha inválida o fuera de rango. Intenta de nuevo.");
            res.writeHead(200, { "Content-Type": "text/xml" });
            return res.end(twiml.toString());
          }
        }
      } else if (state.step === "hora") {
        if (isBack) {
          state.step = "fecha";
          let msg = "📅 Selecciona una fecha dentro de los próximos " + RANGO_DIAS + " días:\n";
          const preview = fechasValidas.slice(0, 10);
          msg += preview.map((f, i) => `${i + 1}. ${f}`).join("\n");
          msg += "\n\nEscribe el número o la fecha (YYYY-MM-DD).\nEscribe 'cancelar' para salir.";
          twiml.message(msg);
          guidedFlows.set(from, state);
          res.writeHead(200, { "Content-Type": "text/xml" });
          return res.end(twiml.toString());
        }
        let selHora = null;
        if (/^\d+$/.test(incomingMsg)) {
          const idx = parseInt(incomingMsg, 10);
          if (idx >= 1 && idx <= (state.horasList || []).length) selHora = state.horasList[idx - 1];
        } else {
          selHora = rawMsg.trim();
        }
        if (!state.horasList || !state.horasList.includes(selHora)) {
          twiml.message(
            "❌ Hora inválida o no disponible. Elige una de: " +
              (state.horasList || []).join(", ") +
              ".\nEscribe 'atrás' para regresar o 'cancelar' para salir."
          );
        } else {
          state.hora = selHora;
          state.step = "nombre";
          twiml.message("👤 Ingresa tu nombre:\nEscribe 'atrás' para regresar o 'cancelar' para salir.");
          guidedFlows.set(from, state);
        }
        res.writeHead(200, { "Content-Type": "text/xml" });
        return res.end(twiml.toString());
      } else if (state.step === "nombre") {
        if (isBack) {
          state.step = "hora";
          twiml.message(
            "⏰ Horas disponibles:\n" +
              (state.horasList || []).map((h, i) => `${i + 1}. ${h}`).join("\n") +
              "\n\nEscribe el número o la hora (HH:MM).\nEscribe 'atrás' para regresar o 'cancelar' para salir."
          );
          guidedFlows.set(from, state);
          res.writeHead(200, { "Content-Type": "text/xml" });
          return res.end(twiml.toString());
        }
        state.nombre = rawMsg.trim();
        state.step = "motivo";
        twiml.message("✍️ Ingresa el motivo de la cita:\nEscribe 'atrás' para regresar o 'cancelar' para salir.");
        guidedFlows.set(from, state);
        res.writeHead(200, { "Content-Type": "text/xml" });
        return res.end(twiml.toString());
      } else if (state.step === "motivo") {
        if (isBack) {
          state.step = "nombre";
          twiml.message("👤 Ingresa tu nombre:\nEscribe 'atrás' para regresar o 'cancelar' para salir.");
          guidedFlows.set(from, state);
          res.writeHead(200, { "Content-Type": "text/xml" });
          return res.end(twiml.toString());
        }
        state.motivo = rawMsg.trim();
        // Crear cita directamente
        try {
          const cita = await crearCita({
            nombre: state.nombre || "Usuario",
            fecha: state.fecha,
            hora: state.hora,
            motivo: state.motivo,
            telefono: from,
          });
          twiml.message(
            `✅ Tu cita ha sido registrada:\n` +
              `cita ${cita.nombre} | ${cita.fecha} | ${cita.hora} | ${cita.motivo}`
          );
        } catch (e) {
          if (e.code === "FECHA_FUERA_DE_RANGO") {
            twiml.message(`❌ No puedes reservar fuera del rango de ${RANGO_DIAS} días.`);
          } else if (e.code === "HORA_INVALIDA") {
            twiml.message("❌ Hora inválida.");
          } else if (e.code === "HORA_OCUPADA") {
            twiml.message("❌ La hora ya no está disponible para esa fecha.");
          } else {
            twiml.message("❌ Ocurrió un error al crear la cita.");
          }
        }
        guidedFlows.delete(from);
        res.writeHead(200, { "Content-Type": "text/xml" });
        return res.end(twiml.toString());
      }
    }

    // Comandos principales
    if (incomingMsg === "reservar" || incomingMsg === "citas" || incomingMsg === "1") {
      const todayStr = getBotToday();
      const fechas = listFechasDesde(todayStr, RANGO_DIAS);
      guidedFlows.set(from, { step: "fecha", fechasList: fechas });
      let msg = "📅 Selecciona una fecha dentro de los próximos " + RANGO_DIAS + " días:\n";
      const preview = fechas.slice(0, 10);
      msg += preview.map((f, i) => `${i + 1}. ${f}`).join("\n");
      msg += "\n\nEscribe el número o la fecha (YYYY-MM-DD).\nEscribe 'cancelar' para salir.";
      twiml.message(msg);
    } else if (incomingMsg.startsWith("cita ")) {
      // Formato actualizado: "cita Nombre | Fecha(YYYY-MM-DD) | Hora | Motivo"
      const partsRaw = rawMsg.slice(5).split("|");
      const parts = partsRaw.map((p) => p.trim());
      if (parts.length === 4) {
        const [nombre, fecha, hora, motivo] = parts;
        try {
          const cita = await crearCita({ nombre, fecha, hora, motivo, telefono: from });
          twiml.message(
            `✅ Tu cita ha sido registrada:\n` +
              `cita ${cita.nombre} | ${cita.fecha} | ${cita.hora} | ${cita.motivo}`
          );
        } catch (e) {
          if (e.code === "FECHA_FUERA_DE_RANGO") {
            twiml.message(`❌ No puedes reservar fuera del rango de ${RANGO_DIAS} días.`);
          } else if (e.code === "HORA_INVALIDA") {
            twiml.message("❌ Hora inválida.");
          } else if (e.code === "HORA_OCUPADA") {
            twiml.message("❌ La hora ya no está disponible para esa fecha.");
          } else {
            twiml.message("❌ Ocurrió un error al crear la cita.");
          }
        }
      } else {
        twiml.message("❌ Formato incorrecto. Usa: cita Nombre | Fecha(YYYY-MM-DD) | Hora | Motivo");
      }
    } else if (incomingMsg === "listar" || incomingMsg === "2") {
      const citas = await obtenerCitas(from);
      if (citas.length === 0) {
        twiml.message("No tienes citas registradas.");
      } else {
        let msg = "📄 Tus citas:\n";
        citas.forEach((c) => {
          msg += `\nID: ${c.id}\nNombre: ${c.nombre}\nFecha: ${c.fecha}\nHora: ${c.hora || '-'}\nMotivo: ${c.motivo}\n---`;
        });
        twiml.message(msg);
      }
    } else if (incomingMsg.startsWith("cancelar ") || incomingMsg.startsWith("eliminar ")) {
        const id = rawMsg.split(" ")[1]?.trim();
        if (!id) {
          twiml.message("❌ Debes indicar el ID. Usa: cancelar <ID>");
        } else {
          try {
            const resp = await eliminarCitaPropia(id, from);
            twiml.message(resp.message);
          } catch (e) {
            if (e.code === "NO_AUTORIZADO") {
              twiml.message("❌ No autorizado: la cita no pertenece a tu número.");
            } else if (e.code === "CITA_NO_ENCONTRADA") {
              twiml.message("❌ Cita no encontrada.");
          } else {
              twiml.message("❌ No se pudo cancelar la cita.");
            }
          }
        }
    } else if (incomingMsg === "contacto" || incomingMsg === "3️⃣" || incomingMsg === "3") {
      twiml.message("📞 Contacto:\nTel: +51 999 999 999\n📍 Dirección: Av. Siempre Viva 123");
    } else if (incomingMsg === "ayuda" || incomingMsg === "4" || incomingMsg === "4️⃣") {
      twiml.message("❓ Ayuda:\n- Escribe 'reservar' para iniciar una reserva.\n- Usa 'listar' para ver tus citas.\n- 'cancelar <ID>' para anular.\n- Formato directo: cita Nombre | Fecha(YYYY-MM-DD) | Hora | Motivo");
    } else if (incomingMsg === "menu" || incomingMsg === "hola") {
      const todayStr = getBotToday();
      twiml.message(buildMenu(todayStr));
    } else {
      // Entradas no reconocidas: mostrar menú
      const todayStr = getBotToday();
      twiml.message(buildMenu(todayStr));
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

function listFechasDesde(hoyStr, dias) {
  const [y, m, d] = hoyStr.split("-").map(Number);
  const start = new Date(y, m - 1, d);
  const out = [];
  for (let i = 0; i <= dias; i++) {
    const cur = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
    const yyyy = cur.getFullYear();
    const mm = String(cur.getMonth() + 1).padStart(2, "0");
    const dd = String(cur.getDate()).padStart(2, "0");
    out.push(`${yyyy}-${mm}-${dd}`);
  }
  return out;
}

function buildMenu(todayStr) {
  return (
    "🩺 Bienvenido a Clínica Médica\n" +
    `Hoy es ${todayStr}\n\n` +
    "Seleccione una opción:\n\n" +
    "1️⃣ Citas 🗓️ - Reservar cita guiada\n" +
    "2️⃣ Mis Citas 📄 - Ver mis citas\n" +
    "3️⃣ Contacto 📞 - Teléfono y dirección\n" +
    "4️⃣ Ayuda ❓ - Preguntas frecuentes\n\n" +
    "Escribe el número o el comando para continuar.\n\n" +
    "Comandos rápidos:\n" +
    "- 'reservar' → iniciar reserva guiada\n" +
    "- 'listar' → ver tus citas\n" +
    "- 'cancelar <ID>' → cancelar una cita\n" +
    "- 'cita Nombre | Fecha(YYYY-MM-DD) | Hora | Motivo'"
  );
}