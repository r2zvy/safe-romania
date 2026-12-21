# SAFE România — Backend automat (Cloudflare Workers + D1)

Acest backend este separat de GitHub Pages. El verifică automat:
- avertizările ANM prin portalul public de date deschise: https://opendata.geo.meteoromania.ro/data/warnings/current.geojson
- arhiva publică de comunicate MApN: https://www.mapn.ro/cpresa/index.php

Verificarea programată este la fiecare 5 minute. API:
- `/health`
- `/api/alerts`
- `/api/alerts?category=weather`
- `/api/alerts?category=security`
- `/api/alerts?category=archive`
- `/api/status`

## Publicare (necesită cont Cloudflare și acțiunile proprietarului)
1. Instalează Node.js pe un calculator și autentifică-te în Cloudflare cu Wrangler.
2. În folderul `backend`, rulează `npx wrangler d1 create safe-romania-db`.
3. Copiază `database_id` primit în `wrangler.toml`, înlocuind `PASTE_DATABASE_ID_HERE`.
4. Rulează `npx wrangler d1 execute safe-romania-db --remote --file=schema.sql`.
5. Rulează `npx wrangler deploy`.
6. Copiază adresa `https://safe-romania-api.<contul-tau>.workers.dev`.
7. Deschide SAFE România → Alerte → Conectare la server și salvează adresa Worker.

Comanda de instalare/execuție presupune Node.js și Wrangler. Nu publica secrete în repository.

## Limitări și verificare
- ANM: se importă avertizările active disponibile în GeoJSON. Structura proprietăților poate evolua; verifică rezultatul în `/api/alerts` după prima sincronizare.
- MApN: titlurile sunt extrase din arhiva publică; rezumatul trimite cititorul la comunicatul integral. Aceste comunicate sunt informări, nu alerte de urgență.
- Nu este integrat un feed public universal RO-ALERT. Nu se pretinde acces la Cell Broadcast sau la istoricul mesajelor din telefon.
- DSU/IGSU și DNSC nu sunt importate automat în această versiune, fiind necesară integrarea și testarea unor feed-uri publice stabile.
- Backend-ul nu trimite încă notificări Push când aplicația este închisă. Actualizarea periodică a interfeței funcționează numai cât timp aplicația este deschisă. Push real necesită subscrieri, chei VAPID și configurarea serviciului Web Push.
- Codul nu este un serviciu oficial al ANM/MApN/DSU și nu înlocuiește RO-ALERT, 112 sau aplicația oficială DSU.
