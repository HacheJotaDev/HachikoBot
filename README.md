# HachikoBot — Aethero Edition

WhatsApp Bot construido con TypeScript y [Baileys](https://github.com/WhiskeySockets/Baileys), con el sistema de comandos portado de [Aethero Framework](https://github.com/Syllkom/Aethero) (MIT).

## Requisitos

- Node.js 18+
- npm o pnpm
- ffmpeg (para stickers, tovid y audio)

## Instalación

```bash
git clone https://github.com/HacheJotaDev/HachikoBot.git
cd HachikoBot
npm install
npm start
```

## Configuración

Edita `config.ts`:

```ts
const config = {
  owners: ['521XXXXXXXXXX'],   // tu número con código de país
  devs: [''],
  prefix: ['.', '!', '#'],
  botName: 'HachikoBot',
  maxSubbots: 3,
}
```

Crea un `.env` si quieres reconocimiento de música (Shazam/ACRCloud):

```env
ACR_HOST=tu-host.acrcloud.com
ACR_ACCESS_KEY=...
ACR_ACCESS_SECRET=...
```

## Comandos

Prefijos: `.` `!` `#`

### 📋 Generales
| Comando | Qué hace |
|---|---|
| `menu` / `help` | Menú principal interactivo con tarjeta Canvas. `.menu <categoria>` por categoría |
| `ping` / `speed` | Latencia con tarjeta visual tipo monitor de pulso |
| `info` | Información del bot |
| `script` / `sc` | Info y arquitectura del framework |
| `creador` | Tarjeta de contacto del desarrollador |
| `join <url>` | Solicita que el bot entre a un grupo (el owner aprueba respondiendo si/no) |
| `settings` / `config` | Panel de configuración del bot y del grupo |
| `subbot` | Sub-bots multi-cuenta: `create <num>`, `status`, `list`, `stop`, `on/off` |

### ⬇️ Descargas
| Comando | Qué hace |
|---|---|
| `play <búsqueda/url>` | YouTube con info y botones de descarga |
| `yta <url/texto>` | YouTube → MP3 |
| `ytv <url/texto>` | YouTube → MP4 |
| `tiktok <url/texto>` | TikTok por enlace (con `hd`) o búsqueda |
| `ig <url>` | Instagram fotos/reels/carruseles |
| `fb <url>` | Facebook HD/SD |
| `spotify <url>` | Spotify MP3 con carátula |
| `apk <nombre>` | APKs de Appteka (`apk dl <id>`) |

### 🔎 Búsqueda
| Comando | Qué hace |
|---|---|
| `anime <nombre>` | Ficha de anime en español (AniList) |
| `bing <texto>` | Búsqueda web con sugerencias |
| `yts <texto>` | Búsqueda múltiple de YouTube |
| `wiki <término>` | Wikipedia con artículos relacionados |
| `letra <canción>` | Letras desde Letras.com |
| `pin <texto/url>` | Pinterest: búsqueda o descarga directa |
| `npm <paquete>` | Descarga el tarball de NPM |

### 🛠️ Herramientas
| Comando | Qué hace |
|---|---|
| `s` | Crea sticker (imagen/video corto citado) |
| `wm pack\|autor` | Sticker con metadatos personalizados |
| `setsticker pack\|autor` | Pack/autor por defecto por usuario |
| `addtspk` / `deltspk` / `tspk` | Tu pack personal de stickers |
| `toimg` | Sticker → imagen (PNG/JPG) |
| `tovid` | Sticker animado → video MP4 |
| `tomp3` | Video citado → MP3 |
| `tourl` | Sube media a la nube (qu.ax/catbox/uguu) y da enlace |
| `get <url>` | Descarga cualquier URL y la reenvía según su tipo |
| `tr <idioma> <texto>` | Traduce texto (MyMemory) |
| `whatmusic` / `shazam` | Reconoce canciones citando audio (ACRCloud) |
| `astk save <nombre>` / `astk <nombre>` | Soundboard personal de audios |
| `sreact save/list/on/off/del` | Stickers de reacción personalizados |
| `vv` | Revela mensajes "ver una vez" (owner) |
| `whois @user` | Info técnica, roles y stats de un usuario |
| `setpp bot/grupo` | Cambia la foto de perfil del bot o grupo |

### 👥 Grupos
| Comando | Qué hace |
|---|---|
| `kick @user` | Expulsa |
| `promote/demote @user` | Da o quita admin |
| `todos <msg>` | Menciona a todos |
| `tag <texto/media>` | Notificación oculta (hidetag) |
| `abrir` / `cerrar` | Abre o cierra el grupo |
| `rules` | Muestra reglas (`.rules <texto>` las fija si eres admin) |
| `ghosts` | Radiografía de actividad; `ghosts kick` purga inactivos |

### 🔒 Owner
| Comando | Qué hace |
|---|---|
| `ban @user` / `unban` | Bloquea el acceso al bot |
| `owner @user` / `deowner` | Añade/quita dueños (runtime) |
| `public` / `private` | Modo público o privado |
| `bconfig` | autoread, notify, anticall con whitelist |
| `> <code>` / `=> <expr>` | Ejecuta JavaScript desde el chat |
| `$ <cmd>` | Shell del servidor (⚠ peligroso) |
| `dmsg` | Borra mensajes de otros sin ser admin (bypass protocolo) |
| `edit <texto>` | Edita el mensaje citado sin marca de "editado" |
| `dump` | Destripa el paquete crudo del mensaje citado |
| `rich --send/--stop` | Tarea progresiva en vivo (mensaje auto-actualizable) |
| `antiprivado on/off/status` | Bloquea chats privados nuevos |

### ⚙️ Middlewares automáticos
Se controlan por chat con `.settings` (on/off):
- **antilink** — borra enlaces de invitación (modos `kick`/`delete`/`warn`)
- **antibot** — expulsa bots con heurística de 3 strikes
- **soloadmin** — solo admins pueden usar comandos
- **autodl** — descarga automática al pegar enlaces de YouTube/TikTok/IG/FB/Spotify
- **blocker** — los baneados no pueden usar el bot

## Arquitectura

```
index.ts        Proceso principal, conexión y extensiones del socket
config.ts       Owners, prefijos y opciones
handler.ts      Pipeline: middlewares → permisos → comando
lib/
  simple.ts     Serializador de mensajes (m)
  middlewares.ts Suite automática (antilink, antibot, soloadmin, blocker, autodl)
  ae/
    extend.ts   fakeOrder, fakeInvoice, mediaMenu, invoice, album
    canvas.ts   Tarjetas visuales (ping, menú, logos)
    media.ts    Convertidores de stickers/ffmpeg
    subbot.ts   Gestor de sub-bots multi-sesión
    helpers.ts  Utilidades compartidas de plugins
    scrapers/   Scrapers originales de Aethero (MIT)
plugins/        Comandos por categoría (52 plugins)
```

## Créditos

- Sistema de comandos, scrapers y builders portados de **[Aethero Framework](https://github.com/Syllkom/Aethero)** de Orwyth/Syllkom — licencia MIT.
- Se conservan los encabezados de atribución en `lib/ae/scrapers/`.

## Advertencia

Este bot **no es un producto oficial de WhatsApp**. Los comandos de protocolo (`dmsg`, `edit`, `dump`) y el uso intensivo pueden llevar a la suspensión del número. Usa un número secundario y no compartas las carpetas `auth/` y `auth_subbots/` (contienen tus sesiones).
