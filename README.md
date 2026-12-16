# StandBy Web 🕰️✨

Una aplicación web progresiva (PWA) ligera, autocontenida y altamente personalizable que convierte cualquier teléfono móvil, tablet o monitor secundario en una pantalla inteligente estilo **StandBy**.

Todo el proyecto está contenido en un **único archivo HTML** sin dependencias externas, pensado para funcionar de manera fluida, sin conexión y con protección para pantallas OLED.

---

## ✨ Características principales

* **10 vistas interactivas** con múltiples variantes visuales cada una:
  1. **Relojes:** Digital, Analógico, Flip 3D, Binario, Fecha gigante, Hoja de calendario, En palabras, Anillos de actividad, Órbita, 7 segmentos, Apilado y Arco solar.
  2. **Vista dividida:** Reloj y fecha a la izquierda con lista de tareas persistente a la derecha.
  3. **Clima en tiempo real:** Efectos visuales dinámicos (sol, lluvia, nieve, niebla, tormenta), pronóstico por horas y a 6 días mediante [Open-Meteo](https://open-meteo.com) (por GPS o ciudad manual).
  4. **Marco de fotos:** Carrusel con efecto *Ken Burns*, filtros (B/N, Sepia, Cálido) y almacenamiento local persistente en el navegador mediante `IndexedDB`.
  5. **Temporizador y Pomodoro:** Ciclos configurables (25/5, 50/10, 90/15, personalizado) y cronómetro con registro de vueltas.
  6. **Calendario:** Vista mensual con día gigante, mes completo o vista semanal.
  7. **Reloj mundial:** Múltiples zonas horarias en formato lista o cuadrícula.
  8. **Info:** Anillos de progreso (día, semana, mes, año), cuenta atrás para eventos, nota gigante y fase lunar actual.
  9. **Ambiente:** Fondo de aurora boreal, cielo estrellado con estrellas fugaces, ejercicios de respiración guiada (4-7-8 y cuadrada) y frase del día.
  10. **Alarmas:** Gestión de múltiples alarmas con repetición por días de la semana y función de posponer (*snooze*).
* **Generador de ruido ambiental (Web Audio API):** Síntesis de sonido en tiempo real sin descargar archivos de audio (ruido blanco, marrón, rosa, lluvia, océano, viento, ventilador y fuego) con temporizador de apagado automático.
* **Modo Noche inteligente:** Filtro monocromático rojo, ámbar, verde o azul activable manualmente, por horario o mediante el sensor de luz ambiental del dispositivo (`AmbientLightSensor`).
* **Protección Anti-Burn-In y OLED:** Fondo negro puro (`#000000`) y desplazamiento periódico sutil de píxeles para proteger pantallas OLED.
* **Instalable (PWA):** Genera su propio manifiesto e icono dinámicamente para añadirse a la pantalla de inicio en iOS y Android, bloqueando la orientación en horizontal y evitando que la pantalla se apague (`Wake Lock API`).

---

## 🕹️ Controles y gestos

| Gesto / Acción | Función |
| :--- | :--- |
| **Deslizar izquierda / derecha** | Cambiar entre las 10 vistas principales |
| **Deslizar arriba / abajo** | Cambiar el estilo o variante dentro de la vista actual |
| **Deslizar vertical en los bordes** | Ajustar el brillo / atenuación de la pantalla |
| **Doble toque** | Acción rápida configurable (atenuar, modo noche, pantalla completa o siguiente vista) |
| **Mantener pulsado** | Abrir el panel de Ajustes |
| **Flechas del teclado** | Navegar entre vistas (`←`/`→`) y variantes (`↑`/`↓`) en escritorio |

---

## 🚀 Instalación y uso

Al ser un proyecto **zero-dependency** en un solo archivo:

1. **Uso directo:** Descarga el archivo `index.html` y ábrelo en cualquier navegador moderno.
2. **En móvil (Recomendado):**
   * Aloja el archivo (por ejemplo, usando **GitHub Pages**) o ábrelo desde tu servidor local.
   * Ábrelo en Safari (iOS) o Chrome (Android) y selecciona **"Añadir a la pantalla de inicio"**.
   * Toca la pantalla inicial para activar el modo pantalla completa, bloquear el giro en horizontal y mantener la pantalla encendida.

---

## ⚙️ Personalización y copias de seguridad

Desde el botón **⚙ Ajustes** (o manteniendo pulsada la pantalla) puedes modificar más de 50 parámetros: tipografías, grosores, colores de acento, visibilidad de vistas, intervalos de protección de pantalla y unidades.

Además, incluye una herramienta de **Exportar / Importar en JSON** para guardar o transferir toda tu configuración, tareas y alarmas entre dispositivos.

---

## 🛠️ Tecnologías utilizadas

* **HTML5 / CSS3:** Variables CSS, Flexbox/Grid, animaciones aceleradas por hardware y soporte para *Safe Areas* (`env(safe-area-inset-*)`).
* **Vanilla JavaScript (ES6+):** Sin frameworks ni librerías externas.
* **APIs del navegador:** `Web Audio API`, `IndexedDB`, `Geolocation API`, `Screen Wake Lock API`, `Fullscreen API`, `Battery Status API` y `Ambient Light Sensor API`.
* **Datos meteorológicos:** [Open-Meteo API](https://open-meteo.com) (gratuita y sin necesidad de API Key).

---

## 📄 Licencia

Este proyecto está bajo la licencia **Creative Commons Atribución-NoComercial-CompartirIgual 4.0 Internacional (CC BY-NC-SA 4.0)**.

* **Atribución (BY):** Debes dar crédito de manera adecuada, brindar un enlace a la licencia e indicar si se han realizado cambios.
* **NoComercial (NC):** No puedes hacer uso del material con propósitos comerciales.
* **CompartirIgual (SA):** Si remezclas, transformas o creas a partir del material, debes distribuir tu contribución bajo la misma licencia del original.

Para más detalles, consulta el texto completo de la licencia en [Creative Commons CC BY-NC-SA 4.0](https://creativecommons.org).
*Atención: este proyecto ha sido hecho con Inteligencia Artificial bajo supervision de un humano.*
