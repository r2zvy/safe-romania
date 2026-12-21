# SAFE România — Modern Dark + Centru de alerte

## Fișiere pentru GitHub Pages
Încarcă în rădăcina repository-ului:
- `index.html`
- `manifest.json`
- `sw.js`
- `icon.svg`
- `alerts.json`

Dacă există fișiere cu aceleași nume, înlocuiește-le și apoi apasă **Commit changes** pe ramura `main`.

GitHub Pages: Settings → Pages → Deploy from a branch → `main` → `/ (root)`.
Site: https://r2zvy.github.io/safe-romania/

## Centru de alerte
Interfața include categorii separate: RO-ALERT, siguranță națională, meteo, cyber și arhivă. Afișează în aplicație titlul, rezumatul, județul, data, emitentul și sursa originală din `alerts.json`. Registrul începe gol în mod intenționat; nu sunt introduse mesaje fictive.

## Limitări esențiale
Această versiune statică NU colectează automat comunicate și NU generează notificări Push reale. Pentru automatizare este necesar un backend găzduit permanent, cu colectoare pentru surse oficiale, verificare/deduplicare, stocare, clasificare și serviciu Web Push. Nu există un flux public universal care să permită unei aplicații independente să intercepteze toate mesajele RO-ALERT Cell Broadcast. Mesajele RO-ALERT primite direct de telefon nu pot fi citite de această aplicație.

Nu prezenta articole sau comunicate ca mesaje RO-ALERT. Înregistrările din categoria RO-ALERT trebuie să provină din copii publice verificabile ale mesajelor/avertizărilor oficiale și să indice sursa. Pentru urgențe, urmează RO-ALERT și sună la 112 când este necesar.

## Hartă
Leaflet + OpenStreetMap + CARTO. Necesită internet pentru hărți și căutare. Localizarea este cerută numai la apăsarea butonului de localizare.
