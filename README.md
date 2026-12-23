# Kühbach Turnier

Mobile Web-App für ein Beerpong-Turnier mit zwei Tischen, die gleichzeitig spielen.
Next.js 16 (App Router, Cache Components), Tailwind 4, MongoDB.

## Ablauf des Turniers

1. **Aufstellung:** Der Admin legt mindestens vier Teams an (Teamname plus zwei Spielernamen).
2. **Gruppenphase:** Alle Teams spielen in einer Gruppe jeder gegen jeden. Der Admin legt fest, welches Spiel an Tisch 1 und welches an Tisch 2 läuft, und trägt danach den Sieger und die übrigen Becher ein. Ein Sieg zählt 3 Punkte, bei Gleichstand entscheidet der Becherunterschied.
3. **Finalrunde:** Erst wenn alle Gruppenspiele gespielt sind, startet der Admin die Finalrunde. Die besten vier spielen das Halbfinale (1. gegen 4., 2. gegen 3.), danach folgen Finale und Spiel um Platz 3. Ab Platz 5 zählt im Endstand die Tabelle.

Früher gab es zwei Gruppen. Ein damit gestartetes Turnier läuft weiter: In der Gruppenphase ergänzt die App beim nächsten Aufruf einmalig die fehlenden Spiele zwischen den Gruppen (`completeGroupGames` in `lib/store.ts`), gespielte Ergebnisse bleiben. Eine schon laufende Finalrunde wird mit ihren Spielen zu Ende gespielt. Die alten Felder `groupId` und `groupNames` in der Datenbank werden ignoriert.

Öffentlich sichtbar sind Tabelle, Plätze (wer spielt gerade wo) und alle Spiele. Sobald die Finalrunde läuft, steht sie als Turnierbaum über der Gruppenphase: Halbfinale (mit der Platzierung aus der Tabelle), darunter Finale für die Sieger und Spiel um Platz 3 für die Verlierer. Die Seiten haben keine Titelzeile, die Navigation unten zeigt, wo man ist. Spiele werden in der Oberfläche nicht durchnummeriert (die Nummer steckt nur als Reihenfolge in der Datenbank). Überall steht der Teamname, die Spieler erscheinen beim Antippen. Die Seiten aktualisieren sich alle 10 Sekunden von selbst.

## Einrichten

```bash
npm install
```

In der `.env` (wird nicht committet) müssen stehen:

| Variable | Bedeutung |
| --- | --- |
| `MONGODB_URI` | Verbindungs-URL zum MongoDB-Cluster |
| `MONGODB_DB` | Name der Datenbank, z. B. `beerpong` (Standard, wenn leer) |
| `ADMIN_PIN` | gemeinsame PIN für den Admin-Bereich |
| `ADMIN_SESSION_SECRET` | langer Zufallswert (mindestens 16 Zeichen) zum Signieren des Admin-Cookies |

Einen Zufallswert erzeugt man zum Beispiel mit `openssl rand -hex 32`.

```bash
npm run dev      # Entwicklung auf http://localhost:3000
npm run build    # Produktions-Build
npm start        # Produktions-Server
npm test         # Tests der Turnierlogik
```

Die nötigen Indizes legt die App beim ersten Datenbankzugriff selbst an.

## Admin-Bereich

Der Admin-Bereich liegt unter `/admin` und ist nirgends verlinkt. Der Admin-Bereich ist bewusst schlicht und kompakt gehalten (kein Verlauf, keine Animationen, Teamnamen immer mit beiden Spielern). Nach der Eingabe der PIN gilt die Anmeldung 12 Stunden. Nur wer angemeldet ist, sieht den Reiter „Admin“.

| Seite | Zweck |
| --- | --- |
| `/admin` | Große Kachel „Nächster Schritt“ (Teams anlegen, Gruppenphase starten, Finalrunde starten), Tische belegen, laufende Spiele beenden, offene Spiele an einen Tisch schicken |
| `/admin/teams` | Teams anlegen, ändern, löschen |
| `/admin/spiele` | alle Spiele, Ergebnisse ändern oder löschen |
| `/admin/turnier` | Phase im Detail, Finalrunde zurücknehmen, **Zurücksetzen** (Gruppenphase und Finalrunde lassen sich auch von der Startseite aus starten) |

### Zurücksetzen

Auf `/admin/turnier` gibt es zwei Stufen, beide mit Rückfrage:

- **Ergebnisse zurücksetzen:** löscht Spielplan und alle Ergebnisse. Die Teams bleiben, das Turnier steht wieder auf Aufstellung.
- **Alles löschen und neu beginnen:** löscht zusätzlich alle Teams.

## Plätze als 3D-Ansicht

Die Startseite „Plätze“ ist ein schematisches Low-Poly-Modell des Turnierraums, gebaut mit [react-three-fiber](https://r3f.docs.pmnd.rs) und nach einem 360°-Foto nachempfunden: Gebäudehülle mit Holzdecke, Tür, Ofen mit Ofenrohr, Fenster, Wandbilder, Lautsprecher, Holzbalken, Kühlschrank und die zwei Tische. Es gibt keine Texturen, Bänke und Personen, aber Details wie Dielen, Deckenbretter, Fensterrahmen und Becher mit Wandstärke und Bier.

Die Optik kommt vom Licht, nicht von Kantenlinien: drei warme Glühbirnen am Firstbalken werfen weiche Schatten (einmal berechnet und dann eingefroren, das spart Akku), dazu eine helle Grundbeleuchtung, eine kleine selbst erzeugte Umgebung für Glanz, eine einfache Verdunklung in Ecken und unter der Decke (`components/room/room-ao.ts`) und eine leichte Randabdunklung über dem Bild. Es werden keine Bilder oder Modelle aus dem Netz geladen.

Die zwei Tische zeigen live, wer wo spielt: An jedem Tischende stehen zehn Becher, rot für Team 1 (hinten) und blau für Team 2 (vorn), darüber ein Schild mit Teamname, Siegen und Niederlagen aus der Gruppenphase („W2 L1“) und den beiden Spielernamen. Ein dunkles Schild in der Tischmitte sagt, um welches Spiel es geht: Gruppenphase, Halbfinale, Finale oder „Spiel um Platz 3“. Ein Tisch ohne Spiel hat blasse Becher und keine Schilder.

Die Kamera steht fest im Raum, mit extremem Weitwinkel, damit man alles auf einmal sieht. Zum Umschauen bewegt man die Maus über das Bild (Mitte = Grundstellung, Rand = ganz nach hinten gedreht) oder zieht mit dem Finger. Man kann sich einmal ganz herumdrehen und auch nach oben und unten schauen. Sobald die Maus das Bild verlässt oder der Finger loslässt, springt der Blick weich in die Grundstellung zurück. Die alte Adresse `/3d` leitet auf die Startseite.

Der Raum ist in `lib/room-dimensions.ts` beschrieben, der Aufbau liegt in `components/room/`. Alle Maße sind aus dem Foto geschätzt.

## Deployment (netcup)

Jeder Push auf `main` startet in GitHub Actions (`.github/workflows/deploy.yml`): Tests, Build (Next.js `output: "standalone"`), Upload nach `apps/beerpong` auf dem netcup-Webhosting und Neustart der App. Die Zugangsdaten liegen nur dort in `apps/beerpong/.env` und bleiben bei jedem Deploy erhalten:

```
MONGODB_URI=…
MONGODB_DB=beerpong
ADMIN_PIN=…
ADMIN_SESSION_SECRET=…   # lange Zufallszeichenfolge, z. B. openssl rand -hex 32
```

Die Datenbank ist MongoDB Atlas, dort muss die IP des Webhostings freigegeben sein (Network Access). Die Seite läuft unter `beerpong.kek0.de` (DNS bei Cloudflare, A-Eintrag auf die IP des Webhostings). In Plesk braucht die Subdomain den Dokumentenstamm `apps/beerpong/public` und eine aktive Node.js-App mit Anwendungsstamm `apps/beerpong`, Startdatei `server.js` und derselben Node-Version wie im Workflow. Die Einrichtung des Servers steht im Repo `plesk` (`docs/github-deploy.md`).

## Design

Bento-Kacheln mit Verläufen, Schrift Figtree, Icons von [lucide](https://lucide.dev). Alle Animationen laufen mit [motion](https://motion.dev) (`motion/react`) und werden abgeschaltet, wenn das Gerät „Bewegung reduzieren“ eingestellt hat. Der Hintergrund ist bewusst ruhig (zwei weiche Farbverläufe, keine Dauer-Animation), das spart Akku. Becher und Ball als SVG dienen nur als Dekoration, sie zeigen keine Spielstände.

### Icons, Manifest und Vorschaubild

Das Zeichen der App (Becher mit Ball auf dem Violett-Pink-Verlauf) steht als SVG in `lib/brand.ts`. Daraus erzeugt `node scripts/make-icons.ts` das Favicon, `app/icon.png`, `app/apple-icon.png` und die Icons für die Installation auf dem Startbildschirm (`public/brand/`). Das ist nur nötig, wenn sich das Zeichen ändert. `app/manifest.ts` beschreibt die App für „Zum Startbildschirm hinzufügen“. Das Vorschaubild für WhatsApp und andere Messenger (`app/opengraph-image.tsx`, 1200 × 630) wird beim Build gerendert, die Schrift kommt aus `@fontsource/figtree`. Die Adresse der Seite steht in `SITE_URL` (`lib/brand.ts`), weil die Vorschaubilder eine volle URL brauchen. Messenger merken sich die Vorschau lange, nach einer Änderung hilft ein Link mit anderem Anhang (zum Beispiel `?v=2`).

## Aufbau

- `lib/tournament.ts`: reine Turnierlogik (Spielplan, Tabelle, Finalrunde, Endstand), getestet in `lib/tournament.test.ts`
- `lib/store.ts`: alle MongoDB-Zugriffe, `lib/mongodb.ts`: Verbindung und Indizes
- `lib/auth.ts`: PIN-Prüfung und signierter Cookie
- `app/actions.ts`: Server Actions, jede prüft die Anmeldung
- `app/`: Seiten, `components/`: wiederverwendbare Bausteine (`motion.tsx` Animationen, `beer-art.tsx` Becher und Ball als SVG)
