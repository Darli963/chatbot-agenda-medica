// src/test/testCitasService.js
import {
  crearCita,
  obtenerCitas,
  actualizarCita,
  eliminarCita,
} from "../services/citasService.js";

async function probarCitasService() {
  console.log("🧪 Iniciando pruebas de citasService...");

  // Crear una cita
  const nuevaCita = await crearCita({
    nombre: "Juan Pérez",
    fecha: "2025-11-05",
    motivo: "Consulta general",
  });
  console.log("✅ Cita creada:", nuevaCita);

  // Listar citas
  const citas = await obtenerCitas();
  console.log("📄 Lista de citas:", citas);

  // Actualizar la cita creada
  const citaActualizada = await actualizarCita(nuevaCita.id, {
    motivo: "Chequeo anual",
  });
  console.log("📝 Cita actualizada:", citaActualizada);

  // Eliminar la cita
  const eliminada = await eliminarCita(nuevaCita.id);
  console.log("🗑️", eliminada);
}

probarCitasService().catch(console.error);
