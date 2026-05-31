# Guía de Despliegue en Render - Ecosistema Impulsa Job

Esta guía describe los pasos necesarios para desplegar y conectar de forma correcta tu frontend (React Vite) y backend (Spring Boot) en la plataforma **Render** utilizando sus planes gratuitos, incluyendo la activación del truco de auto-ping para evitar que la aplicación se duerma.

---

## 1. Requisitos Previos

1. Una cuenta activa en [Render](https://render.com).
2. Tener tu código subido a un repositorio de GitHub o GitLab.
3. Tus credenciales de **Supabase PostgreSQL** (ya pre-configuradas en el archivo `application.yml`).

---

## 2. Paso 1: Desplegar el Backend (Servicio Web de Spring Boot)

El backend maneja la autenticación JWT, interactúa con Supabase y evalúa la afinidad técnica con Gemini AI.

1. En tu panel de Render, haz clic en **New +** y selecciona **Web Service**.
2. Conecta tu repositorio de GitHub y selecciona el directorio del proyecto (en este caso, la carpeta del backend `Pez en Sarten Backend`).
3. Configura los siguientes campos en Render:
   - **Name**: `impulsa-backend`
   - **Environment**: `Java`
   - **Root Directory**: `Pez en Sarten Backend` (si tienes una estructura mono-repo, indica la ruta a la carpeta del backend)
   - **Build Command**: `./mvnw clean package -DskipTests`
   - **Start Command**: `java -jar target/impulsa-backend-0.0.1-SNAPSHOT.jar`
   - **Instance Type**: `Free`
4. Expande la sección **Advanced** y añade las siguientes **Variables de Entorno**:
   - `SPRING_DATASOURCE_URL`: `jdbc:postgresql://aws-1-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require` (o la URL de tu pooler de Supabase)
   - `SPRING_DATASOURCE_USERNAME`: `postgres.rqsmlcenlilasceljwtr`
   - `SPRING_DATASOURCE_PASSWORD`: `Rodrigom@llqui`
   - `GEMINI_API_KEY`: *(Opcional)* Tu API Key de Google AI Studio. Si no se provee, la aplicación usará su motor local inteligente para las evaluaciones.
   - `RENDER_EXTERNAL_URL`: La URL que Render asigna a tu backend (ej. `https://impulsa-backend.onrender.com`).
     
     > [!IMPORTANT]
     > **El Truco del Auto-Ping (Keep-Alive)**: Al proveer la variable `RENDER_EXTERNAL_URL`, activarás el plan Keep-Alive programado que incluimos en el backend (`KeepAliveScheduler.java`). El servidor de Spring Boot se realizará auto-peticiones a su propio endpoint `/api/ping` a través del router externo de Render cada 10 minutos, manteniendo la instancia despierta de forma indefinida y gratuita.

5. Haz clic en **Create Web Service**.

---

## 3. Paso 2: Desplegar el Frontend (Sitio Estático de React + Vite)

El frontend se compila a archivos estáticosHTML/CSS/JS y se sirve de forma extremadamente rápida, gratuita y sin límite de tiempo (los sitios estáticos en Render no se duermen).

1. En tu panel de Render, haz clic en **New +** y selecciona **Static Site**.
2. Conecta el mismo repositorio de GitHub.
3. Configura los campos de la siguiente manera:
   - **Name**: `impulsa-job-front`
   - **Root Directory**: `impulsa-job-front`
   - **Build Command**: `npm run build`
   - **Publish Directory**: `dist`
   - **Instance Type**: `Free`
4. Añade la siguiente **Variable de Entorno**:
   - `VITE_API_URL`: La URL pública de tu backend recién desplegado (ej. `https://impulsa-backend.onrender.com`). *No incluyas barra diagonal al final.*
5. Haz clic en **Advanced**, busca la sección **Redirects/Rewrites** y añade una regla para soportar el enrutamiento de React (HTML5 History API):
   - **Source**: `/*`
   - **Destination**: `/index.html`
   - **Action**: `Rewrite`
6. Haz clic en **Create Static Site**.

---

## 4. Método Alternativo de Keep-Alive (Ping Externo Gratuito)

Aunque el backend incluye un auto-pinger por código, si deseas una capa adicional de redundancia o verificar visualmente el estado del ping, puedes usar un servicio externo 100% gratuito:

### Opción A: Cron-job.org (Recomendado)
1. Regístrate gratis en [cron-job.org](https://cron-job.org).
2. Ve a **Cronjobs** y haz clic en **Create Cronjob**.
3. Configura:
   - **Title**: `Keep Alive Impulsa`
   - **Address (URL)**: `https://TU-BACKEND.onrender.com/api/ping`
   - **Schedule**: `Every 10 minutes`
4. Guarda el cronjob. Esto disparará una llamada externa ligera cada 10 minutos y registrará los tiempos de respuesta.

### Opción B: UptimeRobot
1. Regístrate gratis en [uptimerobot.com](https://uptimerobot.com).
2. Añade un **New Monitor**:
   - **Monitor Type**: `HTTP(s)`
   - **Friendly Name**: `Impulsa Backend`
   - **URL (or IP)**: `https://TU-BACKEND.onrender.com/api/ping`
   - **Monitoring Interval**: `Every 5 minutes`
3. Guarda el monitor. Mantendrá la página despierta y te enviará un correo si el servidor se cae.
