<div align="center">

# Broadcast Planner

### Una grilla. Una señal. Todo el día.

**Planificá, verificá y operá la programación de un canal lineal desde una sala de control web.**

![Grilla 24/7](https://img.shields.io/badge/Grilla-24%2F7-16a34a?style=for-the-badge)
![Browser playout](https://img.shields.io/badge/Playout-Browser-2563eb?style=for-the-badge)
![OBS / vMix](https://img.shields.io/badge/Captura-OBS%20%2F%20vMix-7c3aed?style=for-the-badge)

[Abrir aplicación](https://broadcast-planner.diegodella.ar) · [Manual operativo](https://broadcast-planner.diegodella.ar/manual) · [Reportar un problema](https://github.com/diegodella1/Broadcast-Planner/issues)

</div>

---

## ¿Para qué sirve?

Un canal lineal necesita una respuesta clara a cada momento del día: **qué sale al aire, a qué hora termina, qué viene después y qué mostrar si algo falla**.

Broadcast Planner organiza ese trabajo en un solo lugar. Permite preparar contenido, construir una grilla por fecha y horario, combinar programas grabados con vivos, insertar tandas y promociones, revisar problemas antes de emitir y operar una salida de video desde el navegador.

El caso de uso central es **mantener la programación de un canal 24/7**: cubrir la jornada con contenido editorial, repeticiones, placas y recursos de continuidad, con una operación que pueda supervisarse y transferirse entre turnos.

> **Estado actual:** disponible para operación supervisada. La grilla y los recursos de continuidad ayudan a sostener una señal durante todo el día; la versión actual requiere preparar los días de emisión, validar la captura y contar con intervención del operador ante incidentes. No ofrece una garantía de emisión desatendida ni alta disponibilidad automática.

## Pensado para

| Escenario                                  | Cómo ayuda                                                                                                           |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| **Canal digital de noticias o actualidad** | Combina programas, ventanas en vivo, repeticiones, placas informativas y promociones.                                |
| **Canal temático con catálogo propio**     | Distribuye contenido grabado a lo largo del día y cubre horarios de menor producción con repeticiones y loops.       |
| **Equipo pequeño de producción**           | Centraliza la biblioteca, la grilla y el control de salida para reducir cambios manuales y dudas durante la emisión. |
| **Señal institucional o de eventos**       | Programa piezas, anuncios y placas; permite intervenir la señal cuando comienza una transmisión en vivo.             |
| **Operación con varios turnos**            | Deja checklist, notas de incidentes y registro de acciones para que el siguiente operador tenga contexto.            |

## Del contenido a la señal

```mermaid
flowchart LR
    A["Preparar\nVideos · vivos · placas · música"] --> B["Programar\nDía · horarios · bloques · tandas"]
    B --> C["Verificar\nHuecos · conflictos · medios · fallback"]
    C --> D["Operar\nSalida · monitor · intervención en vivo"]
    D --> E["Browser playout"]
    E --> F["OBS / vMix"]
    F --> G["Encoder y destino de emisión"]
    H["Recursos de continuidad"] --> E
```

**Broadcast Planner resuelve la programación y el playout en navegador.** OBS/vMix recibe la imagen y el audio; la codificación y distribución final se configuran en esa cadena de emisión.

## Herramientas para sostener la grilla

### 📅 Programación por horario

- **Grilla diaria:** bloques con inicio, duración y contenido asociado.
- **Programas, tandas y promos:** organiza la jornada con piezas de distinto propósito.
- **Repeticiones:** reutiliza la biblioteca en diferentes bloques de la programación.
- **Validación de grilla:** identifica huecos, superposiciones y problemas de preparación antes de salir al aire.
- **Loop Builder:** crea secuencias de placas para programar en la grilla, usar como carrusel de continuidad o ambas cosas.
- **Previsualización por bloque:** revisa una pieza antes de incorporarla a la emisión.

### 🎬 Biblioteca y presentación

- Carga de archivos y alta de medios desde URLs públicas compatibles.
- Inspección de duración, formato y metadatos de medios; verificación de disponibilidad para reproducción.
- Reproducción de video MP4 y HLS, imágenes y placas.
- Placas de invitados, clima, mercados y otros datos, según los proveedores configurados.
- Música de fondo para secuencias visuales y carruseles de continuidad.
- Capas gráficas programadas y control de su visibilidad por bloque.
- Indicador opcional **PREVIOUSLY RECORDED** para programas grabados, con ubicación en una de las cuatro esquinas.

### 🎛️ Control al aire

- Monitor del bloque actual, siguiente bloque y estado de salida.
- Intervenciones manuales para tomar la señal con contenido o un vivo.
- Recursos de fallback para cubrir ausencia de contenido o situaciones de reproducción contempladas por el player.
- Recuperación tras recargar: la salida consulta el bloque vigente e intenta retomar el video cerca del tiempo correspondiente a la grilla.
- Runbook con controles previos, notas de operación, incidentes y cierre.
- Operadores identificados, roles de administración y operación, sesiones y auditoría de acciones.

## Ejemplo: un día de programación

Una jornada ilustrativa para un canal de actualidad. Cada franja puede contener varios bloques; no representa una plantilla instalada automáticamente.

| Horario     | Contenido                                  | Objetivo                                           |
| ----------- | ------------------------------------------ | -------------------------------------------------- |
| 00:00–06:00 | Repeticiones, promos y placas              | Cubrir la madrugada con contenido preparado.       |
| 06:00–09:00 | Resumen de noticias, clima y agenda        | Abrir el día con información útil.                 |
| 09:00–12:00 | Programa en vivo y tandas                  | Sostener la ventana editorial principal.           |
| 12:00–14:00 | Entrevistas y contenidos grabados          | Alternar producción propia y piezas de biblioteca. |
| 14:00–18:00 | Programas temáticos y actualizaciones      | Mantener variedad con horarios definidos.          |
| 18:00–22:00 | Programa central, especiales y promociones | Organizar la franja de mayor producción.           |
| 22:00–24:00 | Resumen, repeticiones y transición         | Completar la jornada y preparar el cambio de día.  |

**La continuidad también se programa.** Prepará el siguiente día antes de medianoche, revisá la zona horaria, dejá recursos de respaldo disponibles y probá el cambio de jornada en la máquina de captura.

## Operación diaria en tres etapas

### 1. Preparar

Desde **Prepare** (`/admin/prepare`), incorporá videos, música, imágenes y placas. Revisá duración, disponibilidad y estado de los medios. Elegí contenido de respaldo que ya haya sido probado en la salida.

### 2. Programar

Desde **Program** (`/admin/program`), creá o abrí el día, cargá los bloques y completá los horarios. Usá Loop Builder cuando necesites secuencias visuales. Resolvé los problemas de grilla, configurá el fallback y completá el checklist previo a la emisión.

### 3. Operar

Activá el día y abrí **Operate** (`/admin/operate`). Desde Output, lanzá **Live Browser Output**, hacé clic en **Start Output** para habilitar el audio y verificá imagen y sonido en OBS/vMix. Durante la emisión, seguí el monitor y registrá intervenciones e incidentes.

En un canal continuo, el relevo de turno incluye revisar el bloque actual, próximos contenidos, disponibilidad del día siguiente y problemas pendientes. El cierre del checklist no implica apagar una señal que debe seguir al aire.

## Qué tener en cuenta para una operación 24/7

| Situación                                     | Comportamiento / acción operativa                                                                                                                 |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **No hay un bloque activo**                   | El planificador busca contenido de fallback. Configurá y probá el respaldo; no asumas que un hueco se resolverá con contenido editorial adecuado. |
| **Se recarga el navegador**                   | Se vuelve a resolver el bloque actual y su posición temporal. Puede ser necesario pulsar **Start Output** para recuperar audio.                   |
| **Un vivo se extiende**                       | Un bloque de vivo abierto puede conservar prioridad hasta marcarse como terminado. El operador debe controlar el regreso a la programación.       |
| **Una URL remota expira o falla**             | Revisá la disponibilidad de la fuente, actualizala o intervení la salida. Los medios remotos dependen de su proveedor.                            |
| **Cambia la fecha de emisión**                | Prepará y validá la siguiente jornada; ensayá el cambio de día y la cobertura de continuidad.                                                     |
| **Se cae el equipo de captura o el servidor** | Se necesita recuperación de infraestructura o una cadena redundante externa. El fallback del player no reemplaza esa redundancia.                 |

La zona horaria base actual del playout es **`America/Los_Angeles`**. Está definida en [`lib/helpers/time.ts`](lib/helpers/time.ts). Revisala al adaptar el proyecto a otro canal y verificá también los cambios estacionales de horario.

## Arquitectura

```mermaid
flowchart TB
    Operator["Operador"] --> App["Next.js · Panel y API"]
    App --> DB["D1 · Grilla y estado operativo"]
    App --> Media["R2 · Archivos de medios"]
    App --> Cache["KV · Caché de datos"]
    App --> Providers["Proveedores de datos y fuentes de video"]
    Player["Navegador de playout"] --> App
    Player --> Capture["OBS / vMix · Captura de imagen y audio"]
```

| Capa                 | Tecnología                                       |
| -------------------- | ------------------------------------------------ |
| Aplicación           | Next.js 15, React 19, TypeScript                 |
| Interfaz             | Tailwind CSS, componentes de operación y grilla  |
| Datos                | Drizzle ORM + D1                                 |
| Medios y caché       | R2 + KV                                          |
| Reproducción HLS     | `hls.js`                                         |
| Inspección de medios | `ffprobe` del paquete FFmpeg                     |
| Verificación         | Vitest, Playwright y scripts de smoke tests      |
| Despliegue activo    | Next.js standalone + systemd + Cloudflare Tunnel |

El despliegue activo usa bindings locales persistentes de D1/R2/KV mediante Wrangler. Los archivos históricos de Supabase permanecen como material de migración; **no son el backend requerido para una instalación nueva del código actual**.

## Puesta en marcha local

Necesitás Node.js compatible con las versiones instaladas de Next.js y Wrangler, npm y `ffprobe` disponible en el `PATH`. Para reproducir la salida, usá un navegador con soporte para los formatos de tus medios.

```bash
git clone https://github.com/diegodella1/Broadcast-Planner.git broadcastplanner
cd broadcastplanner
npm ci
cp .env.example .env
```

Editá `.env` antes de iniciar. Para desarrollo local, usá `http://localhost:3450` en ambas variables de origen.

| Variable                                          | Uso                                                                   |
| ------------------------------------------------- | --------------------------------------------------------------------- |
| `APP_ENCRYPTION_KEY`                              | Clave base64 de 32 bytes para cifrado de credenciales almacenadas.    |
| `ADMIN_BOOTSTRAP_TOKEN`                           | Acceso administrativo inicial o de recuperación. Usá un valor propio. |
| `OUTPUT_CAPTURE_TOKEN`                            | Protección de la salida; configurarlo para producción.                |
| `APP_BASE_URL`                                    | Origen de la aplicación usado por el servidor.                        |
| `NEXT_PUBLIC_APP_BASE_URL`                        | Origen público; debe estar definido antes del build.                  |
| `ALERT_WEBHOOK_URL`                               | Destino opcional de alertas operativas.                               |
| `DATA_PROVIDER_API_URL` / `DATA_PROVIDER_API_KEY` | Proveedor opcional para placas de datos.                              |

Generá valores aleatorios por separado para la clave de cifrado y los tokens:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Inicializá el esquema D1 local y arrancá la aplicación:

```bash
npx wrangler d1 migrations apply broadcast-planner-db --local
npm run dev
```

Abrí **[localhost:3450/admin/login](http://localhost:3450/admin/login)**. El modo local utiliza los bindings de [`wrangler.jsonc`](wrangler.jsonc); para recursos remotos, configurá tu propia cuenta, base D1, bucket R2 y namespace KV. No despliegues contra los identificadores incluidos sin revisar la configuración del entorno.

Las migraciones vigentes están en [`drizzle/`](drizzle/). Una base recién creada necesita que cargues los medios, crees la grilla y configures el respaldo antes de emitir.

## Mapa de la sala de control

<details>
<summary><strong>Ver rutas principales</strong></summary>

| Ruta                        | Función                                       |
| --------------------------- | --------------------------------------------- |
| `/admin/prepare`            | Preparación de contenido y recursos visuales. |
| `/admin/program`            | Programación, loops y continuidad.            |
| `/admin/operate`            | Operación de la señal y seguimiento.          |
| `/admin/calendar`           | Calendario de jornadas.                       |
| `/admin/schedule/[date]`    | Grilla diaria detallada.                      |
| `/admin/assets`             | Biblioteca de medios.                         |
| `/admin/guests`             | Invitados y placas asociadas.                 |
| `/admin/slides`             | Biblioteca de placas.                         |
| `/admin/music`              | Música de fondo.                              |
| `/admin/output`             | Control y monitor de salida.                  |
| `/admin/health`             | Diagnóstico operativo y Go Live Drill.        |
| `/admin/runbook/[date]`     | Checklist y notas del día.                    |
| `/admin/audit`              | Registro de acciones.                         |
| `/output/live`              | Salida de playout para captura.               |
| `/output/preview/[blockId]` | Previsualización de un bloque.                |
| `/api/health`               | Resumen de salud para monitoreo.              |
| `/manual`                   | Manual de operación.                          |

</details>

## Despliegue y mantenimiento

La instalación de producción actual ejecuta **releases standalone independientes de la carpeta de desarrollo**, con systemd y Cloudflare Tunnel. Los scripts incluidos contienen rutas de la instalación actual: revisá rutas, usuario, arquitectura del host, variables y bindings antes de usarlos en otro equipo.

```bash
# Instalar o actualizar unidades en el host preparado
bash scripts/install_release_units.sh

# Construir, activar y verificar una release
bash scripts/deploy_local_tunnel.sh deploy

# Volver a la release anterior
bash scripts/deploy_local_tunnel.sh rollback
```

El deploy mantiene releases en `~/.local/share/broadcast-planner/releases`, cambia el enlace `current` y ejecuta comprobaciones locales y públicas. Si falla la activación y existe una release anterior válida, intenta restaurarla.

El estado persistente de los bindings locales vive en `~/.local/share/broadcast-planner/wrangler-state`. Incluí datos, medios y configuración en la estrategia de respaldo; probá la restauración fuera de producción. El rollback de aplicación no revierte cambios de datos.

<details>
<summary><strong>Ruta alternativa: OpenNext / Cloudflare Workers</strong></summary>

El repositorio incluye configuración y comandos para OpenNext/Workers:

```bash
npm run cf:build
npm run cf:preview
```

Es una ruta alternativa que requiere provisionar recursos propios y validar una preview. Las rutas de carga e inspección de medios dependen del runtime Node.js y de `ffprobe`; no debe asumirse equivalencia funcional con el despliegue standalone.

</details>

## Verificación antes de salir al aire

- [ ] Jornada correcta, zona horaria revisada y programación del siguiente día preparada.
- [ ] Bloques con contenido listo y sin conflictos pendientes.
- [ ] Fallback reproducido y verificado en la máquina de captura.
- [ ] Go Live Drill y checklist operativo completados.
- [ ] Salida abierta, audio habilitado y señal recibida correctamente en OBS/vMix.
- [ ] Recuperación tras recarga probada con video y audio.
- [ ] Operador responsable y procedimiento de intervención definidos.
- [ ] Respaldo de datos y medios disponible fuera de la release activa.

Comandos de verificación del proyecto:

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run smoke:http
```

`npm run e2e` ejecuta Playwright. `npm run smoke:prod` comprueba la instalación desplegada con la configuración correspondiente. Mantené secretos y tokens fuera del repositorio, de URLs compartidas y de archivos públicos.

## Próximos pasos del producto

- Mejorar las alertas de desvío temporal, reproducción detenida, silencio y errores de medios.
- Pulir el diseño de las placas y superficies que salen al aire.
- Ampliar herramientas de copia de jornadas y programación recurrente.
- Profundizar las pruebas de continuidad prolongada y recuperación operacional.

Consultá el [manual operativo](https://broadcast-planner.diegodella.ar/manual) y el [backlog de la aplicación](https://broadcast-planner.diegodella.ar/pending). Para reportar un problema, incluí ruta, hora y zona horaria, bloque afectado, resultado esperado y pasos para reproducirlo, sin credenciales.
