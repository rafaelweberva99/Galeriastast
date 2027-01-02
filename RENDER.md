# Puente en Render (26-dic-2026 → 23-ene-2027)

Vercel pausó el proyecto por Active CPU (Hobby) hasta el 23-ene-2027. Mientras tanto el sitio corre en Render (plan gratis),
servicio `galuchastats` creado desde `render.yaml` en la rama `claude/render`.

## DNS en Cloudflare antes del cambio (para volver a Vercel)
| Nombre | Tipo | Contenido | Proxy |
|---|---|---|---|
| galuchastats.com | CNAME | 4314d9a8d6797ef5.vercel-dns-017.com | DNS only |
| www.galuchastats.com | CNAME | galuchastats.com | DNS only |
| galuchastats.com | TXT | google-site-verification=… (no se toca) | DNS only |

Durante Render: `galuchastats.com` y `www` → CNAME `galuchastats.onrender.com` (DNS only).

## Volver a Vercel
1. Confirmar que Vercel salió de la pausa y publicar la versión con el arreglo de CPU.
2. En Cloudflare restaurar los dos CNAME de la tabla de arriba.
3. Pausar o borrar el servicio en Render.

Notas: MAIL/NOTES/CRON_SECRET en Render son distintos a los de Vercel (las notas escritas en Render no se leen en Vercel y viceversa).
El correo queda desactivado en Render (sin GMAIL_USER / GMAIL_APP_PASSWORD).

## 2-ene-2027
Se publicó la Segunda División (merge de claude/segunda-division). El primer deploy en Render falló a los ~60 s sin cambios de código involucrados; se reintentó con este commit.
