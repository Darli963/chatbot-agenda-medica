// src/test/testFirebase.js
import { db } from "../config/firebase.js";

async function testFirestore() {
  try {
    console.log("Conectando a Firestore...");

    // OPCIONAL: Agregar una cita de prueba
    await db.collection("citas").add({
      nombre: "Prueba conexión",
      fecha: new Date().toISOString(),
      motivo: "Test inicial",
    });

    console.log("Documento de prueba agregado ✅");

    // Leer todos los documentos de la colección "citas"
    const snapshot = await db.collection("citas").get();

    console.log("📄 Documentos en la colección 'citas':");
    snapshot.forEach((doc) => {
      console.log(doc.id, "=>", doc.data());
    });

    console.log("✅ Conexión exitosa a Firestore");
  } catch (error) {
    console.error("❌ Error al conectar con Firestore:", error);
  }
}

testFirestore();
