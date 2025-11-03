// src/services/citasService.js
import { db } from "../config/firebase.js";

const collectionName = "citas";

// Configuración de horas disponibles por fecha (sin turnos)
export const HORAS_POR_TURNO = {
  mañana: ["08:00", "09:00", "10:00"],
  tarde: ["14:00", "15:00", "16:00"],
  noche: ["18:00", "19:00", "20:00"],
};
// Lista plana de horas disponibles (union de todos los turnos)
export const HORAS = Array.from(
  new Set([
    ...HORAS_POR_TURNO.mañana,
    ...HORAS_POR_TURNO.tarde,
    ...HORAS_POR_TURNO.noche,
  ])
).sort();
const MS_DIA = 24 * 60 * 60 * 1000;

function esFormatoYYYYMMDD(str) {
  return /^\d{4}-\d{2}-\d{2}$/.test(str);
}

function normalizarFecha(fechaStr) {
  // Si es exactamente YYYY-MM-DD, devolver tal cual para evitar desfasajes por timezone
  if (esFormatoYYYYMMDD(fechaStr)) return fechaStr;
  // Para otros formatos (ISO con hora), convertir a fecha local YYYY-MM-DD
  const d = new Date(fechaStr);
  if (isNaN(d.getTime())) throw new Error("FORMATO_FECHA_INVALIDO");
  const y = d.getFullYear();
  const m = (d.getMonth() + 1).toString().padStart(2, "0");
  const day = d.getDate().toString().padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function validarRangoDias(fechaStr, dias = 30) {
  const hoy = new Date();
  const inicioHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const maxFecha = new Date(inicioHoy.getTime() + dias * MS_DIA);
  let fechaSolo;
  if (esFormatoYYYYMMDD(fechaStr)) {
    const [y, m, day] = fechaStr.split("-").map(Number);
    fechaSolo = new Date(y, m - 1, day);
  } else {
    const d = new Date(fechaStr);
    fechaSolo = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  return fechaSolo.getTime() >= inicioHoy.getTime() && fechaSolo.getTime() <= maxFecha.getTime();
}

export async function obtenerHorasDisponibles(fechaStr) {
  const fecha = normalizarFecha(fechaStr);
  const snapshot = await db
    .collection(collectionName)
    .where("fecha", "==", fecha)
    .get();
  const horasOcupadas = new Set();
  snapshot.forEach((doc) => {
    const data = doc.data();
    if (data.hora) horasOcupadas.add(data.hora);
  });
  return HORAS.filter((h) => !horasOcupadas.has(h));
}

// 🟢 Crear una nueva cita con validaciones de fecha y turno
export async function crearCita(citaData) {
  const { nombre, fecha, motivo, hora, telefono } = citaData;
  if (!nombre || !fecha || !motivo || !hora) throw new Error("DATOS_INCOMPLETOS");

  // Validación de rango (30 días por defecto o vía .env RANGO_DIAS)
  const rango = parseInt(process.env.RANGO_DIAS || "30", 10);
  if (!validarRangoDias(fecha, rango)) {
    const err = new Error(`❌ No puedes reservar fuera del rango de ${rango} días.`);
    err.code = "FECHA_FUERA_DE_RANGO";
    throw err;
  }

  // Validación de hora
  if (!HORAS.includes(hora)) {
    const err = new Error("Hora inválida.");
    err.code = "HORA_INVALIDA";
    throw err;
  }

  const fechaNorm = normalizarFecha(fecha);

  // Control de concurrencia: transacción para validar cupo y hora única
  const result = await db.runTransaction(async (t) => {
    // Unicidad de hora por fecha
    const qHora = db
      .collection(collectionName)
      .where("fecha", "==", fechaNorm)
      .where("hora", "==", hora);
    const snapHora = await t.get(qHora);
    if (!snapHora.empty) {
      const err = new Error("❌ La hora ya no está disponible para esa fecha.");
      err.code = "HORA_OCUPADA";
      throw err;
    }
    const citaParaGuardar = {
      nombre,
      fecha: fechaNorm,
      motivo,
      hora,
      telefono: telefono || null,
      creadaEn: new Date().toISOString(),
    };
    const newRef = db.collection(collectionName).doc();
    t.create(newRef, citaParaGuardar);
    return { id: newRef.id, ...citaParaGuardar };
  });
  return result;
}

// 🔵 Obtener todas las citas
export async function obtenerCitas(telefono) {
  let ref = db.collection(collectionName);
  if (telefono) {
    ref = ref.where("telefono", "==", telefono);
  }
  const snapshot = await ref.get();
  const citas = [];
  snapshot.forEach((doc) => {
    citas.push({ id: doc.id, ...doc.data() });
  });
  return citas;
}

// 🟡 Actualizar una cita por ID
export async function actualizarCita(id, nuevaData) {
  await db.collection(collectionName).doc(id).update(nuevaData);
  return { id, ...nuevaData };
}

// 🔴 Eliminar una cita por ID validando pertenencia (teléfono)
export async function eliminarCitaPropia(id, telefono) {
  const docRef = db.collection(collectionName).doc(id);
  const doc = await docRef.get();
  if (!doc.exists) {
    const err = new Error("Cita no encontrada");
    err.code = "CITA_NO_ENCONTRADA";
    throw err;
  }
  const data = doc.data();
  if (!data.telefono || data.telefono !== telefono) {
    const err = new Error("No autorizado: la cita no pertenece a tu número.");
    err.code = "NO_AUTORIZADO";
    throw err;
  }
  await docRef.delete();
  return { message: `🗑️ Tu cita con ID ${id} fue cancelada.` };
}
