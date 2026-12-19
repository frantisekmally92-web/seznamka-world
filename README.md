# Seznamka World – startovací projekt

Toto je vývojový základ webové seznamky, nikoli již spuštěná veřejná služba.

## Co je připraveno
- Registrace a přihlášení přes Supabase Auth
- Založení a úprava profilu (18+, jméno/přezdívka, věk, město, popis)
- Výpis profilů, odeslání sympatie a nahlášení profilu
- Návrh databáze pro zprávy, administrátorské role a prémiové členství
- Základní Row Level Security (RLS) politiky v SQL

## Co zatím není hotové
- Ověření věku a moderace fotografií/obsahu
- Funkční chatové rozhraní (databázová tabulka je připravená)
- Administrátorský panel
- Platební brána a skutečné účtování Premium
- Bezpečné nahrávání fotografií do úložiště
- Právní dokumenty, procesy GDPR, podpora a provozní monitoring

## Jak projekt spustit
1. Vytvoř projekt v Supabase: https://supabase.com/
2. V Supabase otevři SQL Editor a spusť celý soubor `supabase/schema.sql`.
3. Zkopíruj `Project URL` a veřejný `anon/publishable key` z nastavení API projektu.
4. V kořenové složce vytvoř soubor `.env` podle `.env.example` a doplň obě hodnoty.
5. Nainstaluj Node.js (LTS), potom v terminálu spusť:
   ```bash
   npm install
   npm run dev
   ```
6. Otevři lokální adresu, kterou vypíše Vite.

## Nastavení hlavního administrátora
1. Zaregistruj svůj vlastní účet přes aplikaci.
2. V Supabase otevři Authentication → Users a najdi UUID svého účtu.
3. V SQL Editoru spusť:
   ```sql
   insert into public.user_roles(user_id, role)
   values ('SEM_VLOZ_UUID_SVEHO_UCTU', 'admin');
   ```
4. Nikdy nedávej `service_role` klíč do prohlížeče ani do souboru `.env` s prefixem `VITE_`.

Databázové schéma připravuje oprávnění pro administrátora, ale tento balíček zatím neobsahuje administrátorské UI. Administrátorský účet se přiděluje bezpečně ručně v databázi.

## Před veřejným spuštěním
Nezveřejňuj službu bez odborné bezpečnostní kontroly RLS, ověření věku, moderace a nahlašování, zásad ochrany osobních údajů, podmínek služby, retenčních lhůt, procesu mazání účtů a testů obnovy. Pro platby použij ověřenou platební bránu a stav předplatného potvrzuj výhradně serverovým webhookem; nikdy nevěř hodnotě zaslané klientským prohlížečem.
