# Guía de configuración y uso de EvalúaQR

Guía paso a paso para quien no programa. La plataforma vive en dos servicios gratuitos:

- **Supabase**: la base de datos, las cuentas y los archivos.
- **Vercel**: la página web, en **https://evaluaqr.vercel.app**.

El código está en GitHub (`LDGAndreaM/plat.evaluacionproyectosfinales`). Cada vez que se sube un cambio a GitHub, Vercel publica la nueva versión sola en uno o dos minutos.

---

## 1. Configuración de Supabase (una sola vez)

Entra a **https://supabase.com**, inicia sesión y abre el proyecto **evaluacion-proyectos-finales**.

### 1.1 Dirección de la página

1. En el menú de la izquierda: **Authentication → URL Configuration**.
2. En **Site URL** escribe: `https://evaluaqr.vercel.app` y presiona **Save**.
3. En **Redirect URLs** presiona **Add URL**, escribe `https://evaluaqr.vercel.app/**` (con los dos asteriscos) y guarda.

> Sin esto, los correos de confirmación y de "olvidé mi contraseña" mandan a una dirección equivocada.

### 1.2 Cómo entran los usuarios

En **Authentication → Sign In / Providers**:

- **Allow anonymous sign-ins**: debe estar **activado**. Es lo que permite que el jurado evalúe sin crear cuenta.
- **Confirm email**: recomendamos **desactivarlo**. El plan gratuito de Supabase solo envía unos 2 correos por hora; con la confirmación activa, si varios maestros se registran el mismo día, algunos no recibirán el correo.
  - Si prefieres dejarlo activo, considera configurar un servicio de correo propio en **Authentication → Emails → SMTP Settings**.

### 1.3 Iniciar sesión con Google (con Firebase)

El botón **Continuar con Google** ya está en la página. Firebase muestra la ventana de “Elige tu cuenta de Google” y Supabase sigue guardando las cuentas y los datos. Se configura una sola vez:

**A. En Firebase** (con tu cuenta de Gmail): https://console.firebase.google.com

1. **Crear un proyecto** (o “Agregar proyecto”). Nombre: `EvaluaQR`. Puedes desactivar Google Analytics. Presiona **Crear proyecto**.
2. Menú izquierdo: **Compilación → Authentication → Comenzar**.
3. Pestaña **Método de acceso** → **Google** → activa **Habilitar**.
   - **Nombre público del proyecto**: `EvalúaQR` (es lo que verán los maestros en la ventana de Google).
   - **Correo de asistencia**: tu correo. Presiona **Guardar**.
4. Vuelve a abrir **Google** en esa misma lista y despliega **Configuración del SDK web**. Copia el **ID de cliente web** y el **Secreto de cliente web** (los usarás en Supabase).
5. Pestaña **Configuración → Dominios autorizados → Agregar dominio**: escribe `evaluaqr.vercel.app` y agrégalo.
6. Engranaje ⚙️ (arriba a la izquierda) → **Configuración del proyecto** → sección **Tus apps** → ícono **web `</>`**. Nombre: `EvalúaQR web` (no marques Hosting) → **Registrar app**. Aparece un bloque `firebaseConfig`; copia los valores de `apiKey`, `authDomain`, `projectId` y `appId`.

**B. En Vercel**: proyecto → **Settings → Environment Variables**. Agrega:

| Nombre | Valor (de `firebaseConfig`) |
| --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | `apiKey` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | `projectId` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | `appId` |

Después ve a **Deployments → ⋯ → Redeploy**.

> Estos valores de `firebaseConfig` son públicos por diseño (los ve el navegador); no son contraseñas.

**C. En Supabase**: **Authentication → Sign In / Providers → Google**

1. Activa **Enable Sign in with Google**.
2. En **Client IDs** pega el **ID de cliente web** de Firebase (paso A.4).
3. En **Client Secret** pega el **Secreto de cliente web** (paso A.4).
4. Activa **Skip nonce checks** (necesario porque la ventana de Google la abre Firebase).
5. Presiona **Save**.

Listo: abre https://evaluaqr.vercel.app/login y presiona **Continuar con Google**. Si un maestro ya tenía cuenta con el mismo correo, entra a esa misma cuenta con sus eventos y herramientas.

**D. Botón oficial de Google (recomendado, evita que el navegador bloquee la ventana)**

1. Entra a https://console.cloud.google.com con la cuenta del proyecto de Firebase y elige el proyecto **EvaluaQR** (arriba a la izquierda).
2. Menú → **APIs y servicios → Credenciales**. En *ID de clientes de OAuth 2.0* abre **Web client (auto created by Google Service)**.
3. En **Orígenes autorizados de JavaScript** → **Agregar URI** → `https://evaluaqr.vercel.app` → **Guardar**. (Puede tardar unos minutos en aplicarse.)
4. Copia el **ID de cliente** de esa misma página (termina en `.apps.googleusercontent.com`; es el mismo que pegaste en Supabase).
5. En Vercel → *Settings → Environments* agrega `NEXT_PUBLIC_GOOGLE_CLIENT_ID` con ese ID y `NEXT_PUBLIC_GOOGLE_BUTTON` = `oficial`, y haz **Redeploy**. (Sin `NEXT_PUBLIC_GOOGLE_BUTTON` se sigue usando Firebase.)

Con esto el botón de Google lo dibuja Google y su ventana nunca se bloquea. Si aparece `origin_mismatch`, falta el paso 3 en el mismo cliente cuyo ID pusiste en Vercel.

Si aparece un aviso en amarillo al usar el botón, el mismo aviso dice qué paso falta (por ejemplo, “dominio no autorizado” = paso A.5).

### 1.4 Antes de cada evento (importante)

En el plan gratuito, Supabase **pausa el proyecto si no se usa en 7 días**. Unos días antes del evento:

1. Entra a supabase.com y abre el proyecto.
2. Si aparece **Paused**, presiona **Restore project** y espera unos minutos.
3. Abre https://evaluaqr.vercel.app e inicia sesión para confirmar que todo funciona.

---

## 2. Configuración de Vercel (ya está hecha)

En **https://vercel.com** → proyecto → **Settings → Environment Variables** deben existir estas tres variables:

| Nombre | Valor |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://iphvcgrkqgxatkpykzev.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_fQr8qP3LmhhiqIhKg8djug_0U7niWrE` |
| `NEXT_PUBLIC_SITE_URL` | `https://evaluaqr.vercel.app` |

Si agregas o cambias alguna, ve a **Deployments**, abre el menú **⋯** de la publicación más reciente y elige **Redeploy** para que se aplique.

> Estas claves son públicas por diseño (las ve el navegador). La seguridad la dan las reglas de la base de datos: cada organizador solo ve sus eventos y cada evaluador solo sus evaluaciones.

---

## 3. Cómo usar la plataforma en un evento

### Semanas antes

1. Entra a **https://evaluaqr.vercel.app** → **Crear cuenta** (o **Iniciar sesión**).
2. **Mis eventos → Nuevo evento**: nombre, fecha, sede, logo, portada y color.
   - Para probar antes, usa **Crear evento de demostración**.
   - Para reutilizar el del semestre pasado: abre ese evento → **Ajustes → Duplicar evento**.
3. **Proyectos**: agrega cada equipo (nombre, integrantes, **semestre**, categoría, stand) o usa **Importar CSV** con la plantilla descargable.
4. **Formularios → Nuevo formulario**: usa la rúbrica precargada, una plantilla, o **Importar desde Excel (CSV)**.
   - Revisa las ponderaciones (deben sumar 100 %).
   - Preguntas de opciones: **Opción única (○)** deja elegir solo una; **Selección múltiple (☐)** deja marcar varias (se suman sus puntos). En cualquiera de las dos puedes activar o quitar **Permitir varias respuestas** en el panel de la pregunta. En el CSV usa `opcion_unica` o `seleccion_multiple` (los nombres anteriores `opcion_multiple` = una sola y `casillas` = varias siguen funcionando).
   - Usa **Vista previa** para contestarlo como si fueras jurado.
   - Presiona **Guardar** y luego **Publicar**.
5. **Ajustes**: PIN opcional, método de cálculo, cuántos lugares premiar y co-organizadores.

### Días antes

6. **Códigos QR → Generar PDF**: elige "1 QR por hoja" (cartel para cada stand) o "6 por hoja" (para recortar). Imprime en tamaño carta.
7. Pega cada QR en su stand. Pon el QR general en la entrada o compártelo por WhatsApp junto con el PIN.

### El día del evento

8. **Resumen → Abrir evaluaciones**.
9. Los evaluadores escanean el QR con la cámara del celular, escriben su nombre (y el PIN si lo pusiste) y evalúan. No necesitan cuenta.
10. Sigue el avance en **Resultados** (se actualiza solo). Si un proyecto tiene pocas evaluaciones, aparece un aviso para mandar a alguien a evaluarlo.

### Al terminar

11. **Resumen → Cerrar evaluaciones** (ya nadie puede cambiar respuestas).
12. En **Resultados** revisa empates y usa **desempatar** si el jurado lo decide.
13. **Resumen → Publicar resultados**.
14. Abre **Pantalla de premiación** (botón en Resultados), presiona **Pantalla completa** y usa **Modo revelar**: con la flecha → o la barra espaciadora se revela del último lugar al primero. Puedes cambiar a una categoría o a un semestre en el selector de arriba.
15. Descarga **Excel** (todas las respuestas), **CSV** o **PDF** (reporte con logo) para tu archivo.

La dirección de la premiación es `https://evaluaqr.vercel.app/premiacion/CÓDIGO` (el código del evento aparece en Resumen).

---

## 4. Herramientas para maestros

En el menú superior, **Herramientas**. Son gratuitas y todo lo que guardes queda en tu cuenta (sección **Mis creaciones**), donde puedes abrir, duplicar o eliminar.

- **Mapa conceptual** y **Diagrama de flujo**: agrega figuras desde la izquierda (o con doble clic en el lienzo), escribe su texto con doble clic y conéctalas arrastrando desde los puntos de una figura hasta otra. Selecciona una conexión para escribir las palabras de enlace (mapa) o *Sí / No* (flujo). **Ordenar** acomoda todo automáticamente en vertical u horizontal. Cambia colores y formas en el panel derecho, deshaz con Ctrl+Z y descarga el resultado como **PNG** o **Imprímelo**.
- **Tablero de trivia**: juego de preguntas por categorías y puntos para competir por equipos. En **Editar tablero** eliges cuántas categorías y filas (y cuántos puntos vale cada fila), escribes cada pregunta con su respuesta (puede llevar imagen), nombras a los equipos y eliges el tiempo para responder. También puedes **Importar CSV** con las columnas *categoria, puntos, pregunta, respuesta*. En **Jugar** (ideal en pantalla completa) toca una casilla, presiona **Mostrar respuesta** y suma o resta los puntos al equipo que respondió; **Resultados** muestra el ranking y **Reiniciar** empieza otra partida.
- **Ruleta**: escribe las opciones (una por línea) y presiona **Girar** o la barra espaciadora. Con **Agregar ruleta** puedes tener hasta 4 ruletas en la misma pantalla (por ejemplo, *Temas* y *Alumnos*): cada una tiene su nombre, lista, colores y botón, y **Girar todas** las gira juntas y muestra los resultados juntos. Activa *Quitar al ganador después de cada giro* para no repetir; el ganador se quita al cerrar el resultado o al volver a girar. **Pantalla completa** para proyectarla.
- **Sopa de letras**: escribe las palabras (una por línea); la sopa se genera sola. Elige tamaño, diagonales y palabras al revés. **Nueva distribución** acomoda las palabras de otra forma.
- **Crucigrama**: escribe cada palabra con su pista, o usa **Pegar lista** (por ejemplo, dos columnas copiadas de Excel). Si alguna palabra no se cruza, prueba **Nueva distribución** o agrega palabras que compartan letras.

- **Ficha interactiva** (como las “worksheets” en línea): escribe el nombre, instrucciones y tema, y sube tu **PDF** (o imágenes). Cada página se convierte en imagen y encima colocas, arrastrando desde la izquierda:
  - **Que se califican solos**: Texto (respuesta corta), Opción única, Casillas, Lista, Sopa de letras, Hablar (el alumno responde en voz alta, en Chrome/Edge), Arrastrar + Soltar y Unir.
  - **Que calificas tú**: Respuesta abierta.
  - **De apoyo**: Audio MP3, Escuchar (lee un texto en voz alta), Texto simple, Enlace, PowerPoint/Google Slides y YouTube.
  - Selecciona un elemento para escribir su respuesta correcta y sus **puntos** (para que una pregunta valga más). Arrastra la esquina para cambiar el tamaño.
  - **Probar como alumno** te deja contestarla y calificarla sin guardar nada.
  - Con **Compartir**, tus alumnos la contestan desde el celular escribiendo su nombre y grupo (sin cuenta), ven su calificación al terminar y la ficha te llega en la pestaña **Respuestas**, donde calificas las respuestas abiertas, dejas un comentario y descargas todo en Excel.

Para todas:

- **Guardar** guarda en tu cuenta (aparece “Sin guardar” cuando hay cambios).
- **Imprimir** (sopa y crucigrama) genera una hoja tamaño carta con espacio para nombre y fecha, y opcionalmente una hoja de respuestas. En la ventana de impresión puedes elegir “Guardar como PDF”.
- **Compartir** activa un enlace (y QR) para que tus estudiantes resuelvan la sopa o el crucigrama, o giren la ruleta, desde su celular sin crear cuenta. Desactívalo cuando quieras.

---

## 4b. Aula: grupos y estudiantes

**Cuentas.** Al registrarse, cada persona elige **Soy docente** o **Soy estudiante**. Los docentes ven Aula, Evaluación de proyectos y Herramientas; los estudiantes solo ven sus grupos. (Si alguien entra con Google por primera vez, se le pregunta una sola vez.)

**Crear un grupo.** Menú → *Aula · Mis grupos* → **Crear nuevo grupo**: nombre, materia, periodo, semestre, color, **ícono o foto de la materia**, descripción y días/horario. En *Ícono o foto de la materia* elige **Iniciales** (como antes), **Ícono** (banco integrado con buscador: tipografía, código, cámara, laboratorio…) o **Foto** (sube una imagen; se recorta en cuadrado). Se cambia cuando quieras en *Configuración* y lo ven también tus estudiantes.

**Agregar estudiantes (3 formas):**
1. **Importar lista:** pestaña *Estudiantes* → **Importar lista**. Usa la lista que entrega la escuela con las columnas **ID, Nombre, Correo personal, Correo institucional** (con la fila de encabezados). Puedes subirla como **CSV** o copiar las columnas en Excel y pegarlas en *“O pega la lista copiada de Excel”*. El ID se guarda como matrícula; el correo institucional es el principal y el personal queda como alterno: el estudiante entra al grupo con cualquiera de los dos. (También se acepta el formato anterior: Nombre, Apellidos, Correo, Matrícula, Grupo, ID.) Antes de importar, deja marcada la casilla **“Enviar a cada estudiante un correo de invitación”** para que les llegue un correo (desde evaluaqr@gmail.com, con tu nombre) con el botón *Unirme al grupo*, el código y el correo con el que deben crear su cuenta; si te responden, la respuesta te llega a ti.
   - **Enviar invitaciones (N):** en la pestaña *Estudiantes* manda el correo a quienes aún no lo han recibido. El ícono de avión de papel de cada estudiante invitado lo **reenvía** (se puede repetir cada 10 minutos). Los invitados que ya recibieron el correo muestran un sobre en su etiqueta *Invitado*.
   - Al **Agregar** un estudiante a mano también puedes enviarle la invitación.
   - **Con Google:** el enlace de invitación muestra **Continuar con Google**. Si el estudiante elige su cuenta institucional (la misma con la que lo importaste), entra al grupo en ese momento, sin crear contraseña ni confirmar correo.
   - Para que funcione, el envío de correos debe estar configurado en Vercel (GMAIL_USER y GMAIL_APP_PASSWORD). Gmail permite unos 500 correos al día. Verás una vista previa: las filas con errores (correo inválido, nombre vacío) o duplicadas no se importan y puedes descargar el **reporte de errores**.
2. **Agregar uno por uno** con el botón *Agregar*.
3. **Enlace o código:** en *Resumen* aparece el código del grupo (ej. `7J8ZS6E`), el enlace y un QR que puedes **proyectar en clase**.

Los estudiantes importados o agregados aparecen como **Invitado**. Cuando crean su cuenta (o inician sesión) **con ese mismo correo**, entran al grupo solos y pasan a **Activo**. Si alguien usa otro correo, puede entrar con el código.

**Configuración del grupo:** editar datos, cerrar inscripciones, generar un código nuevo, archivar al terminar el periodo (se conserva todo) o eliminar.

**Mi perfil** (menú lateral o tu foto arriba a la derecha): foto, teléfono, correo de contacto y "sobre mí". Solo te ven tus estudiantes (si eres docente) o tus docentes (si eres estudiante).

## 4c. Asistencia con QR

**Antes de la primera clase (opcional):** grupo → *Asistencia* → *Ajustes*.
- **Tolerancia:** minutos para contar como *Presente*; después es *Retardo*.
- **Ubicación del aula:** estando en el salón, toca *Usar mi ubicación actual*, ajusta el radio (80–150 m) y guarda. Si activas *Exigir ubicación*, quien se registre sin ubicación o fuera del radio queda *Pendiente de revisión*.

**En clase:** *Asistencia* → elige 2, 5, 10 o 15 min → **Mostrar QR de asistencia**. Proyecta en *Pantalla completa*. El QR y el código de 6 dígitos **cambian cada 30 segundos**, así que una foto enviada por WhatsApp deja de servir. Ves en vivo quién se registra; puedes dar más minutos o **Cerrar pase de lista** (quien no se registró queda con *Falta*).

**Los estudiantes** escanean con la cámara del celular (o escriben el código en *Asistencia*) y eligen *Registrar con mi ubicación* o *sin ubicación*. La ubicación se toma una sola vez y solo la ve el docente.

**Corregir:** abre cualquier sesión y toca P (Presente), R (Retardo), F (Falta), J (Justificada) o ? (Revisión). Cada cambio queda en el **historial** (ícono de reloj).

**Justificantes:** el estudiante los envía desde *Justificantes* (motivo + PDF/JPG/PNG). Tú los ves en *Asistencia → Justificantes*: **Aprobar** (las faltas de esas fechas pasan a *Falta justificada*), **Pedir más información** o **Rechazar** (con comentario). Los archivos son privados.

**Descargar:** *Asistencia* → *Descargar (CSV)*: lista con una columna por sesión y el % de cada estudiante.

## 4d. Actividades y tareas

**Crear:** grupo → *Actividades y tareas* → **Nueva actividad**. Elige el tipo:
- **Tarea** o **Investigación:** el estudiante entrega texto, archivos (hasta 25 MB c/u) y/o un enlace; tú eliges qué formas aceptas.
- **Interactiva:** asigna una de tus creaciones (ficha, trivia, sopa de letras, crucigrama, mapa, diagrama, ruleta). Las **fichas se califican solas** (en el servidor, no se puede hacer trampa); las demás el estudiante las marca como completadas.

Agrega instrucciones, archivos o enlaces de apoyo, fecha límite (hora de Sonora), si aceptas entregas tardías y con cuánto **descuento**, cuántos **intentos**, la calificación máxima y una **rúbrica** por criterios (la suma se convierte a la calificación máxima). Puedes **publicar ahora, programar** una fecha o guardar como **borrador**.

**En equipos:** marca *En equipos*, guarda y en la actividad usa **Formar al azar** (eliges cuántos por equipo) o mueve a cada estudiante a mano. Cualquier integrante entrega por todo el equipo y la calificación es para el equipo.

**Calificar:** abre la actividad y toca a un estudiante (o equipo): ves su texto, enlace y archivos, llenas la rúbrica o la calificación y dejas comentarios. **Devolver para corregir** le permite un intento más. En las fichas, **Usar calificación automática** califica a todos de una vez.

**Seguimiento:** *Actividades y tareas → Seguimiento* muestra una tabla con cada estudiante y actividad: Pendiente, Entregado, Tarde, No entregado, Devuelto o su calificación.

**Estudiantes:** en el menú *Actividades* ven Pendientes / Entregadas / Calificadas con avisos de vencimiento, entregan desde el celular y ven su calificación, la rúbrica y tus comentarios.

**Colores por semestre:** en los eventos, cada semestre tiene su color en Proyectos, Códigos QR, Resultados y en la vista del jurado.

## 4e. Calificaciones y reportes

**Calificaciones** (grupo → *Calificaciones* → **Ponderaciones y escala**):
- Escala **0–10 o 0–100** y calificación aprobatoria.
- **Rubros** con su porcentaje (deben sumar 100). Cada rubro es de un tipo: *Promedio de actividades*, *% de asistencia* o *Captura manual* (examen, participación, proyecto…).
- Si tienes más de un rubro de actividades, eliges a cuál pertenece cada actividad (también al crearla).
- Opciones: si las actividades vencidas sin entregar cuentan como 0, y si los estudiantes ven su calificación.

En la tabla capturas los rubros manuales (escribe y presiona Enter) y ves por estudiante cada rubro, la **calificación final**, su **asistencia** y su **% de entregas** por separado. En rojo, quien va reprobando; abajo de su nombre, los motivos de riesgo. Un rubro sin datos (examen aún no capturado) no cuenta todavía.

**Reportes** (grupo → *Reportes*, o menú *Reportes y resultados*): Lista de estudiantes, Asistencia por sesión, Resumen de asistencia, Justificantes, Seguimiento de entregas, Calificaciones por actividad, Calificación final, **Estudiantes en riesgo** (reprobando, asistencia < 80 % o 2+ entregas faltantes) y **Reporte individual** de un estudiante. Cada uno en **Excel, CSV o PDF**.

**Estudiantes:** en el menú *Calificaciones* ven su calificación actual con el desglose por rubro, su asistencia y sus entregas (si tú lo permites).

## 4f. Notificaciones y calendario

**Notificaciones (campana arriba a la derecha):** el número indica cuántas tienes sin leer; toca una para ir directo a lo que avisa.
- **Estudiantes:** nueva actividad (las programadas avisan en su fecha), calificación obtenida, devolución para corregir, pase de lista abierto, falta registrada, respuesta a su justificante y **recordatorio cuando una actividad vence en menos de 24 h** y no la han entregado.
- **Docentes:** nueva entrega, nuevo justificante (o actualizado) y estudiante que se unió a un grupo.
- *Ver todas* abre la lista completa, donde puedes marcar todo como leído o borrar las leídas. (Por ahora no se envían correos.)

### Google Classroom: entregan allá, calificas aquí

Los estudiantes ven las tareas y suben sus trabajos en Classroom. EvalúaQR trae las tareas y las entregas (solo los enlaces; los archivos siguen en Drive) para que califiques con tus rúbricas y todo quede en tu concentrado junto con la asistencia y los justificantes.

**Configurar una sola vez (Google Cloud, con la cuenta del proyecto de Firebase):**

1. https://console.cloud.google.com → arriba a la izquierda elige el proyecto **EvaluaQR**.
2. **APIs y servicios → Biblioteca** → busca **Google Classroom API** → **Habilitar**.
3. **APIs y servicios → Pantalla de consentimiento de OAuth** (o *Google Auth Platform*):
   - Tipo de usuario **Externo**, estado **Prueba**.
   - En **Usuarios de prueba** → **Agregar usuarios** → escribe tu correo @potros (y el de cualquier otro docente que lo vaya a usar). Así no hace falta que Google revise la app.
4. **APIs y servicios → Credenciales** → abre **Web client (auto created by Google Service)**:
   - En **Orígenes autorizados de JavaScript** agrega `https://evaluaqr.vercel.app` → **Guardar**.
   - Copia el **ID de cliente**.
5. En Vercel → *Settings → Environments*: `NEXT_PUBLIC_GOOGLE_CLIENT_ID` = ese ID → **Redeploy**. (El acceso de Google sigue siendo con Firebase.)

**Usarlo:**

1. En el grupo → **Actividades y tareas** → **Traer tareas de Classroom**. Elige tu cuenta @potros y acepta los permisos (solo lectura). La primera vez eliges qué clase de Classroom corresponde al grupo.
2. Marca las tareas y presiona **Traer**. Se copian título, instrucciones, fecha y puntos (si la tarea no tiene puntos, se usan 10). Volver a traerlas actualiza esos datos.
3. Abre la tarea → **Traer entregas de Classroom**. Aparecen las entregas con los enlaces a Drive; califica como siempre (puntos o rúbrica). Puedes volver a traerlas las veces que quieras; las calificaciones no se pierden.
4. Los alumnos se emparejan por correo (institucional o personal de tu lista). Si alguien entregó con otro correo, EvalúaQR te dice su nombre para que lo corrijas en Estudiantes.

Notas: la calificación **no** se copia de regreso a Classroom (Google solo lo permite en tareas creadas por la propia app); los alumnos la ven en EvalúaQR. Si al conectar aparece “acceso bloqueado” o un error de permisos con tu cuenta @potros, el administrador de Google de ITSON tiene bloqueadas las apps externas y hay que pedirle que permita EvalúaQR.

**Compartir desde EvalúaQR:** en actividades creadas aquí aparece **Compartir en Classroom** (crea la tarea en Classroom con el enlace), y en Estudiantes **Publicar invitación en Classroom**.

**Calendario** (menú *Calendario académico* / *Calendario*): vista por mes con entregas, publicaciones programadas (solo docente), días de clase según el horario del grupo, pases de lista y eventos de evaluación. Toca los filtros de colores para ocultar o mostrar cada tipo. Con **Agregar a mi calendario (.ics)** descargas las entregas y eventos de los próximos 6 meses para Google Calendar, Outlook o el calendario del celular (con aviso un día antes).

**Avisos, co-docentes y más:** pestaña *Avisos* para anuncios al grupo (llegan como notificación); en *Configuración* agregas **co-docentes** por correo y **duplicas el grupo** para el siguiente periodo (con actividades como borrador, sin alumnos). En cada entrega hay **Comentarios** para conversar con el estudiante. La guía con capturas está en **Ayuda** (menú lateral o `/ayuda`).

**Inicio:** ahora muestra *Próximas fechas* y la gráfica de asistencia (del periodo para el docente; personal para el estudiante).

## 4g. Privacidad y datos personales

- **Herramienta no oficial:** la página principal, el inicio de sesión y los documentos legales aclaran que EvalúaQR la creó un docente para facilitar su trabajo, y que no está autorizada, administrada ni respaldada por ITSON. El texto está en `src/lib/legal.ts` (`INDEPENDENCE_NOTICE` y `INDEPENDENCE_SHORT`).
- **Aviso de privacidad, Términos y Cookies** están en `/privacidad`, `/terminos` y `/cookies`, enlazados desde la página principal, el inicio de sesión y Mi perfil.
- **Antes de publicar**, completa en `src/lib/legal.ts` el nombre del responsable, el correo de contacto y el domicilio (`LEGAL.owner`, `LEGAL.contactEmail`, `LEGAL.address`). Mientras estén vacíos, los textos muestran un texto genérico. Si cambias el aviso, sube `PRIVACY_VERSION` y `LEGAL_UPDATED`.
- Al **crear cuenta** (correo o Google) hay que aceptar el aviso. Las cuentas que ya existían lo aceptan una sola vez en la pantalla de bienvenida.
- Al subir un **justificante** el estudiante da consentimiento expreso, porque puede contener datos de salud.
- **Eliminar mi cuenta** (Mi perfil → Privacidad): se escribe ELIMINAR para confirmar. Se borran la cuenta y sus archivos; si es docente, también sus grupos, eventos y herramientas.

## 4h. Respaldo, app instalable y correos

- **Respaldo del grupo:** en *Reportes* está "Descargar respaldo". Genera un ZIP con los reportes en Excel, la calificación final en PDF, un PDF por estudiante, las entregas, los justificantes y el material de las actividades. Se arma en el navegador, así que no tiene límite de tamaño del servidor.
- **App instalable:** en Android/Chrome aparece "Instalar app" en el menú lateral. En iPhone, el botón muestra los pasos (Safari → Compartir → Agregar a inicio).
- **Tarea diaria (Vercel Cron, `vercel.json`):** todos los días a las 7:00 (hora de Sonora) llama a `/api/cron/diario`. Esa llamada hace una consulta mínima para que el plan gratuito de Supabase no pause el proyecto y, si el correo está configurado, envía el resumen diario.
- **Resumen diario por correo:** cada usuario lo activa o desactiva en *Mi perfil → Correos*; viene activado. Solo se envía si hay novedades o tareas que vencen en las próximas 30 horas. Para que funcione, agrega en Vercel → Settings → Environment Variables:
  - `CRON_SECRET`: un texto largo al azar que inventes.
  - `SUPABASE_SERVICE_ROLE_KEY`: en Supabase → Project Settings → API Keys (la llave secreta).
  - `GMAIL_USER` y `GMAIL_APP_PASSWORD`: la cuenta de Gmail que envía y su contraseña de aplicación.
  Después de guardarlas, vuelve a desplegar (Deployments → Redeploy).

## 5. Preguntas frecuentes

**Un evaluador cambió de celular o borró su navegador.** Al volver a escanear se le pide su nombre otra vez y aparece como evaluador nuevo. Sus evaluaciones anteriores se conservan con su nombre original.

**Varios jurados comparten un celular o tablet.** Después de terminar, cada uno presiona **"¿No eres tú?"** para que el siguiente escriba su nombre.

**Me equivoqué en una pregunta y ya hay evaluaciones.** Puedes corregirla en el constructor; el ranking se recalcula con la nueva configuración. Evita borrar preguntas que ya tienen respuestas.

**Quiero que otro maestro me ayude.** Pídele que cree su cuenta y agrégalo en **Ajustes → Co-organizadores** con permiso de edición o solo lectura.

**No llega el correo de confirmación.** Revisa spam. Si sigue sin llegar, desactiva **Confirm email** (paso 1.2) y pide a la persona que inicie sesión directamente.

---

## 6. Instalarla desde cero en otro proyecto de Supabase (opcional)

Solo si algún día quieres una copia independiente (por ejemplo, para otra escuela):

1. Crea un proyecto nuevo en supabase.com.
2. Abre **SQL Editor** y ejecuta, **en orden**, el contenido de cada archivo de la carpeta `supabase/migrations/` del repositorio (`0001_…`, `0002_…`, … hasta el último). Copia, pega y presiona **Run** en cada uno.
3. Haz los pasos de la sección 1 con la nueva dirección.
4. En **Project Settings → API Keys** copia la **Project URL** y la **Publishable key**, y ponlas en las variables de Vercel (sección 2) de un proyecto nuevo de Vercel conectado al mismo repositorio de GitHub.
