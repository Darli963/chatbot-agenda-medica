// src/services/citasService.js
import { db } from "../config/firebase.js";

const collectionName = "citas";

// 🟢 Crear una nueva cita
export async function crearCita(citaData) {
  const ref = await db.collection(collectionName).add(citaData);
  return { id: ref.id, ...citaData };
}

// 🔵 Obtener todas las citas
export async function obtenerCitas() {
  const snapshot = await db.collection(collectionName).get();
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

// 🔴 Eliminar una cita por ID
export async function eliminarCita(id) {
  await db.collection(collectionName).doc(id).delete();
  return { message: `Cita con ID ${id} eliminada correctamente` };
}
