# ⚽ MaxStats

> **Tu analista de fútbol con IA.** Probabilidades reales, modelo Dixon-Coles y explicaciones en lenguaje natural. Gratis, sin humo y sin casa de apuestas detrás.

---

## 🧠 ¿Qué es MaxStats?

MaxStats es una **PWA (Progressive Web App)** que analiza partidos de fútbol y te da probabilidades calculadas con un modelo estadístico **Dixon-Coles**, acompañadas de una explicación generada por IA.

No es una casa de apuestas. No cobra comisiones. No promete ganancias. Solo te da **datos para que decidas tú**.

| | |
|---|---|
| 🎯 **Probabilidades 1X2** | Local, empate y visitante |
| 📈 **xG esperado** | Goles esperados de cada equipo |
| 🥅 **Mercados clave** | Over/Under, BTTS, hándicap, DNB, win-nil… |
| 🤖 **Análisis de Max** | IA que interpreta los números, sin inventarlos |
| 🎫 **Registro de apuestas** | Guarda lo que juegas y se verifica solo |
| 📊 **Historial y acierto** | Tu porcentaje de acierto, pendientes y resueltas |
| 📲 **Instalable** | Funciona como app nativa en móvil y escritorio |
| 📴 **Offline** | Pantalla offline y caché de assets |

---

## 🚀 ¿Cómo funciona?


1. **Eliges una competición** (La Liga, Premier, Champions…).
2. **Eliges un partido** próximo.
3. MaxStats **trae datos** de football-data.org (forma, posición, H2H, splits local/visitante).
4. **Calcula** probabilidades con Dixon-Coles sobre una matriz exacta de goles (sin Montecarlo).
5. **Gemini explica** los números en 2–3 frases, sin inventar cifras.
6. Si quieres, **registras tu apuesta** y la app la verifica automáticamente cuando termina el partido.

---

## 🧩 Stack

| Capa | Tecnología |
|---|---|
| 🖥️ Frontend | Next.js 16 (App Router), React 19, Tailwind CSS 4 |
| 🗄️ Base de datos | PostgreSQL + Drizzle ORM |
| 🔌 API externa | football-data.org (plan gratis, 10 req/min) |
| 🤖 IA | Gemini (REST, sin SDK) |
| 📱 PWA | Service Worker propio, manifest, offline shell |
| 🧪 Tipado | TypeScript estricto |
| 🧹 Lint | ESLint 9 flat config |

---

## 📦 Instalación rápida

```bash
# 1. Clona e instala
git clone <tu-repo> maxstats
cd maxstats
npm install

# 2. Configura las variables de entorno
cp .env.example .env.local
# edita .env.local con tus claves

# 3. Crea las tablas
npm run db:push

# 4. Genera iconos y screenshots PWA
npm run assets

# 5. Arranca
npm run dev
