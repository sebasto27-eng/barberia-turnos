# Turnos de Barbería

Micro app para reservar turnos en una barbería. Sitio estático (HTML + JS, sin build) desplegado en Vercel, con los datos en Supabase.

## Cómo funciona

1. El cliente elige servicio, barbero, día y horario libre, y deja nombre y teléfono.
2. El turno se guarda en Supabase. Si dos personas eligen el mismo horario, solo la primera lo consigue.
3. Se abre un botón de WhatsApp con el mensaje ya escrito para el barbero elegido; el cliente toca **Enviar** y el barbero confirma por WhatsApp.

## Panel de administración

Entrá a `/admin` (por ejemplo https://barberia-turnos-delta.vercel.app/admin) con el usuario administrador. Desde ahí se agregan o editan barberos y su WhatsApp, se cambian precios y servicios, se ajustan días y horarios de atención, y se ven o cancelan los próximos turnos.

Para sumar otro administrador: crealo en Supabase → Authentication → Users → Add user (con *Auto Confirm User*) y agregá su email (en minúsculas) a la tabla `admins`.

## Configurar la barbería a mano (en Supabase → Table Editor)

| Tabla | Qué cambiar |
|---|---|
| `barbers` | Nombre y `whatsapp` de cada barbero: **solo dígitos con código de país**, por ejemplo `5493465123456` (Argentina: 54 + 9 + característica + número). `active = false` lo oculta. |
| `services` | Nombre y precio (en pesos, sin puntos) de cada servicio. `sort` define el orden. |
| `settings` | `shop_name`, `open_days` (0 = domingo … 6 = sábado), `start_min`/`end_min` (minutos desde las 00:00; 600 = 10:00), `step_min` (duración del turno), `days_ahead`. |
| `bookings` | La agenda: todos los turnos con nombre y teléfono. Cambiá `status` a `cancelado` para liberar un horario. |

Los cambios se ven en el sitio al recargar; no hace falta volver a desplegar.

## Seguridad

- La clave de `config.js` es la *publishable key* de Supabase, pensada para el navegador.
- La tabla `bookings` no se puede leer desde el sitio: solo se exponen los horarios ocupados (función `taken_slots`) y la reserva (función `book_slot`, que valida día, horario y que el turno esté libre).

## Desarrollo local

```bash
python3 -m http.server 8000
```
