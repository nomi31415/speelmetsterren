# Handleiding: de website in gebruik nemen

Docenten loggen in met e-mailadres en wachtwoord. Inloggen met Google is een extra optie.

Deze handleiding loopt stap voor stap door alles wat je moet instellen. Schermen en menunamen van Supabase en Google veranderen regelmatig. Staat een knop er net anders, zoek dan naar de naam die er het meest op lijkt.

## 1. Een Supabase-project maken

1. Ga naar supabase.com en maak een account (inloggen met GitHub of e-mail kan).
2. Klik op **New project**. Kies een naam en een sterk databasewachtwoord. Bewaar dat wachtwoord in een wachtwoordmanager.
3. Kies bij **Region** een regio in de Europese Unie, bijvoorbeeld Frankfurt. Zo blijven de namen van leerlingen binnen de EU.
4. Kies het gratis plan en klik op **Create new project**. Wacht tot het project klaar is (een paar minuten).

Let op: gratis projecten worden voor zover ik weet gepauzeerd als ze een tijd niet worden gebruikt. Controleer dit in je project en open het dashboard een dag voor een les, zodat de site zeker werkt.

## 2. De database klaarzetten

1. Klik links op **SQL Editor** en dan op **New query**.
2. Open `supabase-setup.sql` in een teksteditor, kopieer **alles** en plak het in het tekstvak.
3. Klik op **Run**. Je ziet "Success. No rows returned".
4. Controleer in **Table Editor** of de tabellen `classes`, `students`, `lesson_content`, `articles`, `game_results` en `profiles` er staan.

Voer dit bestand maar één keer uit. Een tweede keer geeft de fout "already exists". Die fout is onschuldig.

## 3. De URL en de sleutel in de website zetten

1. Ga naar **Project Settings → API Keys**. Kopieer de **Publishable key** (begint met `sb_publishable_`).
2. Klik bovenaan het project op **Connect** of ga naar **Project Settings → API** voor de **Project URL** (`https://....supabase.co`).
3. Open `js/supabase-client.js` en vervang `SUPABASE_URL` en `SUPABASE_ANON_KEY` door deze twee waarden. Laat de aanhalingstekens staan.
4. Gebruik nooit de **secret key** in de website. Die omzeilt alle beveiliging.

## 4. De website lokaal testen

Dubbelklikken op `index.html` werkt niet. Start een lokale server:

- **VS Code:** installeer de extensie **Live Server**, open de map `website` en klik rechtsonder op **Go Live**. De site opent op een adres zoals `http://127.0.0.1:5500`.
- **Zonder VS Code:** open een terminal in de map `website`, voer `python -m http.server 8000` uit en ga naar `http://localhost:8000`.

## 5. Toegestane adressen instellen (nodig voor inloggen)

1. Ga in Supabase naar **Authentication → URL Configuration**.
2. Zet bij **Site URL** het adres waar de site draait, bijvoorbeeld `http://127.0.0.1:5500`.
3. Voeg bij **Redirect URLs** toe:
   - `http://127.0.0.1:5500/**`
   - `http://localhost:5500/**`
   - later ook het echte adres van je website, bijvoorbeeld `https://jouwsite.nl/**`.

Zonder deze stap werkt inloggen met Google en de link in de bevestigingsmail niet.

## 6. Inloggen met e-mail en wachtwoord

Dit is de standaard manier van inloggen voor docenten en werkt zonder extra instellingen. Ga naar **Authentication → Sign In / Providers → Email** (in oudere versies: **Providers → Email**).

- Staat **Confirm email** aan, dan krijgen nieuwe docenten een e-mail met een bevestigingslink. Dat is veiliger.
- Het gratis plan verstuurt maar een beperkt aantal e-mails per uur. Voor een paar docenten is dat genoeg.

## 7. Inloggen met Google

**In Google Cloud:**

1. Ga naar console.cloud.google.com en log in met een Google-account.
2. Maak een nieuw project (bovenaan **Select a project → New project**).
3. Ga naar **APIs & Services → OAuth consent screen** (of **Google Auth Platform**). Kies **External**, vul een app-naam in (de naam van je site) en je e-mailadres. Voor alleen e-mail en profiel zijn geen extra rechten nodig.
4. Ga naar **Credentials → Create credentials → OAuth client ID**. Kies **Web application**.
5. Kijk eerst in Supabase (**Authentication → Sign In / Providers → Google**) naar de **Callback URL**. Die ziet eruit als `https://<jouw-project>.supabase.co/auth/v1/callback`. Zet die URL bij **Authorized redirect URIs** in Google.
6. Klik op **Create**. Kopieer de **Client ID** en de **Client secret**.

**In Supabase:**

1. Ga naar **Authentication → Sign In / Providers → Google**, zet **Enable** aan en plak de Client ID en Client secret.
2. Klik op **Save**.

Staat de Google-app nog op "Testing"? Dan kunnen alleen testgebruikers die je zelf toevoegt inloggen. Zet de app op **In production** zodra andere docenten mogen inloggen.

## 8. Jezelf beheerder maken

Alleen een beheerder kan de lessen (titels en aanwijzingen) aanpassen op de pagina Lessen. Andere docenten kunnen ze alleen lezen.

1. Maak een account op `docenten/login.html` en log een keer in.
2. Ga in Supabase naar **Authentication → Users** en kopieer je **User UID**.
3. Voer in de **SQL Editor** (nieuwe query!) uit:

```sql
update public.profiles set is_admin = true where id = 'PLAK-HIER-JE-UID';
```

## 9. De eerste klas

1. Log in op `docenten/login.html` en ga naar **Klassen**.
2. Vul een naam in, kies een toegangsniveau en klik op **Klas aanmaken**.
3. Geef de code aan je leerlingen. Zij vullen hem in op de startpagina (hoofdletters of kleine letters maken niet uit).

## 10. De site online zetten

De site bestaat alleen uit losse bestanden, dus elke statische hostingdienst werkt. Kopieer de hele map `website`. Daarna:

1. Voeg het echte adres toe bij **Redirect URLs** (stap 5).
2. Zet bij **Site URL** het echte adres.
3. Bij Google hoeft niets te veranderen, want die verwijst naar Supabase.

## 11. Een foto voor de startpagina

De achtergrond komt nu van Unsplash. Download voor de echte site een foto, zet hem in een map `afbeeldingen` en pas `--welkom-foto` bovenaan `css/style.css` aan naar bijvoorbeeld `url("../afbeeldingen/ruimte.jpg")`. Zo wordt het IP-adres van leerlingen niet naar een externe partij gestuurd.

## 12. Privacy

De site slaat de voornaam van leerlingen, hun klas en later spelresultaten op. Dat zijn persoonsgegevens van kinderen. Overleg met de school over toestemming van ouders en over de privacyverklaring, en vul de contactgegevens in op `over.html`.

## 13. Upgrade naar fase 1 (bestaande installatie)

Zie `MIGRATIE-FASE1.md` voor de stappen om de nieuwe bestanden en de database-aanpassingen toe te voegen.
