# Notre Avent

Calendrier de l'Avent à deux : https://obstraqueur.github.io/Notre_Avent/

- Chaque jour, l'un des deux prépare un cadeau pour l'autre (une photo, un mot doux, un verset) ; on alterne.
  Le cadeau reste caché jusqu'au jour venu, puis l'autre « ouvre son paquet ».
- La méditation du jour sur Ruth (même calendrier que https://obstraqueur.github.io/Calendrier_Avent/).

Pas de connexion : chacun a son lien personnel (`?k=CLÉ`), retenu ensuite par le navigateur.
Page statique (`index.html`, `assets/app.js`, `assets/app.css`). Les données et les photos (réduites) sont dans
Supabase (même projet que « Cadeaux de Noël ») ; les règles sont dans
`Cadeaux_de_Noel/supabase/migrations/20261201130000_notre_avent_liens.sql` : tout passe par des fonctions qui
demandent la clé, et le cadeau d'un jour n'est lisible par l'autre qu'à partir de ce jour (heure de Paris).
