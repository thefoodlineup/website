# Changelog

Alle wijzigingen per versie. Nieuwste bovenaan.

## [1.47.0] - 2026-12-01

- Toestemming intrekken ruimt nu ook de Meta-gegevens in localStorage op (`lastExternalReferrer`, `lastExternalReferrerTime`), naast de marketingcookies.
- Inline nieuwsbriefblok in stories stuurt `web_aanmeldbron=story` mee, net als het blok onder de story, zodat de herkomst in HubSpot niet leeg blijft.

## [1.46.0] - 2026-11-18

- Eventpagina's (CMS 'Events'): knop 'Zet in je agenda' geeft op desktop de keuze Google Agenda, Outlook (Microsoft 365) of Apple/overige (.ics); op telefoon en tablet direct het .ics (hele dag zonder einddatum, anders van start tot eind). 'Deel met je +1' opent op telefoon het deelmenu en kopieert op desktop de link. Lege menugangen, menukaart en links worden verborgen.
- Aanmelding via een eventformulier (`data-form="event"`) stuurt `tflu_event_signup` naar de dataLayer in plaats van `tflu_form_submit`, zodat het geen lead telt. 'Zet in je agenda' stuurt `tflu_event_calendar`.

## [1.45.0] - 2026-11-17

- Nieuwsbriefformulier stuurt `lifecyclestage=subscriber` mee, zodat nieuwe aanmelders niet meer als 'lead' in HubSpot komen. Bestaande leads en klanten houden hun fase (HubSpot zet de fase niet terug).

## [1.44.0] - 2026-11-17

- Formulieren sturen de taal van de pagina mee (`hs_language`: nl/en), zodat de Nederlandse en Engelse takken in HubSpot werken. Het veld is als verborgen veld toegevoegd aan de drie Web 2026-formulieren in HubSpot.

## [1.43.2] - 2026-11-17

- Eventtype-pagina's: de chips onder 'Ook voor' zijn op telefoon weer horizontaal te scrollen (lijst werd breder dan de kolom).

## [1.43.1] - 2026-11-17

- Bedankt-melding offerte en contact: 'Je ontvangt een bevestiging op [e-mail]' in plaats van 'een bevestiging met je aanvraag', tot de nieuwe bevestigingsmail met samenvatting in HubSpot staat.

## [1.43.0] - 2026-11-16

- Spamfilter laag 1 op alle formulieren (offerte, contact, nieuwsbrief): onzichtbare honeypot, minimale invultijd (2 s) en echte interactie (toets, klik, tik of focus), maximaal 5 inzendingen per 10 minuten per browser. Bots krijgen de bedankt-melding, maar er gaat niets naar HubSpot en er telt geen conversie.
- Inhoudscontrole met zichtbare melding: geen links in naam/bedrijf, maximaal één link en geen HTML/BBCode in het bericht, geen bericht in vooral Cyrillisch/Chinees schrift, geen wegwerp-e-mailadressen.

## [1.42.0] - 2026-11-16

- Smooth scroll vloeiender: parallax, menubalk, plakkende filters en inhoudsopgave worden met Lenis in hetzelfde frame bijgewerkt als de scrollpositie (`lenis.on('scroll')`), in plaats van een frame later via het scroll-event. Daardoor geen schokjes meer in de parallaxbeelden.
- Geen `lenis.resize()` meer bij elke `transitionend` (gaf tijdens scrollen extra layoutberekeningen bij elke inschuif- en hoveranimatie); Lenis houdt de paginahoogte zelf bij.
- Parallax schrijft de transform direct (meten en schrijven gescheiden); plakkende filters lezen geen `getComputedStyle` meer per frame.

## [1.41.0] - 2026-11-16

- Formulieren krijgen `data-hs-do-not-collect="true"`: HubSpot 'verzamelde formulieren' pakt ze niet op, zodat een inzending niet dubbel in HubSpot komt (wij versturen zelf via de Forms API).

## [1.40.0] - 2026-11-16

- Smooth scroll met Lenis 1.3.26 (via jsDelivr, laadt pas na de pagina): alleen met muis/trackpad, niet op touch en niet bij 'minder beweging'. Pauzeert als het menu de pagina vastzet; scrollgebieden binnen de pagina scrollen zelf.
- Alle scrollsprongen vanuit code (ankers, formulier, FAQ-index) lopen via één helper die Lenis gebruikt als die actief is.

## [1.39.0] - 2026-11-16

- Beweging per formaat: inkomen bij scrollen op tablet en telefoon met kortere afstand en sneller tempo (desktop 1,5rem / .9s, tablet 1,125rem / .75s, telefoon .875rem / .6s); kaarten op telefoon 50 ms na elkaar (max 3), eerder in beeld.
- Niet storend bij herhaalbezoek: een pagina die je deze sessie al zag, of via terug/vooruit opent, komt direct in beeld (geen inkomen, geen optellen).
- Parallax op grote beelden (hero, foto naast tekst, offerteblok): alleen vanaf 992px met muis, max ±6% van de kaderhoogte, alleen transform, alleen zolang in beeld.

## [1.38.0] - 2026-11-16

- Nieuwsbrief: verborgen veld web_aanmeldbron krijgt de herkomst mee (footer, story, stories, overig). 'footer' = binnengekomen via #nieuwsbrief (footerlink of /nieuwsbrief).

## [1.37.1] - 2026-11-16

- Locaties: de twee filterrijen plakken samen als één balk (niet per rij), en op telefoon niet (te veel scherm).

## [1.37.0] - 2026-11-16

- Filterbalk op Stories, Cases en Locaties plakt bovenin zodra je erlangs scrolt (onder de menubalk, of tegen de bovenrand als het menu weg is), over de volle breedte met de achtergrond van de sectie en een zachte schaduw.
- CSS-variabele --tflu-nav-offset: hoogte van de zichtbare menubalk (0 als hij weg is).

## [1.36.0] - 2026-11-16

- Menubalk t/m 1199px weer altijd wit (geen transparante stand meer, dus geen kleurwissel bij scrollen op iPhone). Schaduw zodra je scrolt.
- Wegschuiven/terugkomen reageert pas op een duidelijke beweging (16px in één richting) en negeert terugveren en de iOS-adresbalk.

## [1.35.0] - 2026-11-16

- Menubalk schuift weg bij naar beneden scrollen (na 120px) en komt terug bij omhoog scrollen, op alle schermen. Blijft staan als het menu open is of bij toetsenbordfocus.
- T/m 1199px is de menubalk bovenaan transparant over de donkere hero en verder wit met een zachte schaduw.

## [1.34.0] - 2026-11-16

- Touch (iPad, tablet, telefoon): alle :hover-effecten worden op apparaten zonder muis uit de stylesheets gehaald (Webflow en eigen CSS), zodat niets meer blijft 'hangen' na een tik. In de plaats komt directe tikfeedback (:active). Burger-animatie, menupanelen en inkomen bij scrollen blijven.
- Menu openen laat de pagina niet meer verspringen: de ruimte van de scrollbalk blijft gereserveerd (scrollbar-gutter).
- Promokaarten in het megamenu alleen vanaf 1200px.

## [1.33.0] - 2026-11-16

- Megamenu: burger en schuifpanelen nu tot en met 1199px (was 991px), zodat de menu-items op kleine laptops en een liggende iPad nooit over twee regels vallen. De bijbehorende CSS staat in de head-code van de site.
- Hover-lijn onder tekstlinks met pijl (Alle event catering, Alle cases e.d.), stories, contactlinks en megamenu dichter op de tekst.

## [1.32.0] - 2026-11-15

- Herkomst van een bezoek (eerste pagina, UTM) wordt alleen nog bewaard met toestemming voor analytische cookies; bij intrekken weggehaald.
- Bij geweigerde marketingcookies wordt ook Google Ads-opslag in de browser (_gcl_ls e.d.) opgeruimd.
- Externe spelers via `[data-consent-embed]` (Spotify) laden pas na toestemming voor marketingcookies; daarvoor een uitlegblok met knop naar de cookievoorkeuren en link 'Luister op Spotify'.

## [1.31.2] - 2026-11-15

- Schuine overgang: kleur van de volgende sectie ook herkennen als die op het binnenblok staat (padding-global is-navy), zodat Home de overgangen houdt.

## [1.31.1] - 2026-11-15

- Schuine navy overgang onder de cases-slider alleen als de sectie eronder ook navy is (Home, Event catering). Op Offerte en andere pagina's met een witte sectie eronder verdwijnt hij, inclusief de gereserveerde ruimte.

## [1.31.0] - 2026-11-13

- Foutmeldingen in formulieren krijgen het waarschuwingsicoon uit het design (sitebreed).
- 'Vorige stap' in het offerteformulier krijgt een pijl naar links (schuift 4px bij hover); 'Vorige stap' links en 'Verstuur aanvraag' rechts, zoals in het design.

## [1.30.0] - 2026-11-13

- Bedankt-melding: `[data-done-email]` toont het ingevulde e-mailadres (zonder adres: `[data-done-mailline]` met `data-fallback`). `[data-form-summary]` toont de samenvatting van de offerteaanvraag.
- Staging-preview `?formpreview=bedankt` zit nu in het script (alle formulieren), met voorbeeldadres en voorbeeld-samenvatting.

## [1.29.1] - 2026-11-13

- Pijl in knoppen krimpt niet meer weg als de knop smal is (o.a. 'Aanmelden' in het nieuwsbriefblok).

## [1.29.0] - 2026-11-13

- Verzendknoppen van alle formulieren (offerte, contact, nieuwsbrief) worden een knop met tekst + pijl, gelijk aan 'Volgende stap', met dezelfde hover-animatie. Tekst 'Even geduld…' tijdens verzenden blijft werken.

## [1.28.1] - 2026-11-13

- Formulieren: labels met een leeg for="" (Webflow) worden gerepareerd. Keuzeknoppen bij 'Wat voor event organiseer je?' en 'Hoeveel gasten verwacht je?' zijn weer aan te klikken (blauw met witte tekst), en labels zijn weer gekoppeld aan hun veld (klik op label = focus, schermlezers).

## [1.28.0] - 2026-11-13

- Deel dit verhaal: kopieerknop toont 'Link gekopieerd' (navy labeltje, gele vink); op telefoon/tablet opent dezelfde knop het deelmenu van het toestel.
- Aanmeldblok in het artikel alleen bij stories vanaf 300 woorden (onderaan staat al 'Nog meer zin in eten?').

## [1.27.3] - 2026-11-13

- Aanmeldblok in stories: e-mailveld even hoog als de knop (56px). Webflow: ruimte tussen veld en 'Je kunt je altijd weer afmelden' (signup_note margin-top 0.875rem).

## [1.27.2] - 2026-11-13

- Stories: 'Lees het verhaal' bij de uitgelichte story krijgt bij hover dezelfde onderstreping als de andere tekstlinks, alleen onder de tekst.

## [1.27.1] - 2026-11-13

- FAQ: na zoeken of filteren blijft de plakkende linkerkolom (met zoekveld) onder de navigatie staan; de vragenkolom krijgt minimaal de hoogte van de linkerkolom en de lijst scrolt terug naar boven als je lager op de pagina stond.

## [1.27.0] - 2026-11-13

- Vacature: 'Solliciteer via e-mail' en het mailadres in de sollicitatietekst krijgen het onderwerp 'Sollicitatie: [titel vacature]'.

## [1.26.2] - 2026-11-13

- Vacaturerij: pijl in het rondje schuift niet meer op bij hover; alleen het rondje kleurt wit met navy pijl.

## [1.26.1] - 2026-11-13

- Vacaturerij: geen lichter vlak meer; in plaats daarvan tekent de scheidingslijn onder de rij geel in van links naar rechts (zoals de onderstreping bij links), titel geel, rondje wit.

## [1.26.0] - 2026-11-13

- Vacaturerij (Werken bij): bij hover schuift een lichter navy vlak van links over de hele rij en wordt de titel geel; het rondje vult wit met een navy pijl die iets opschuift. Bij minder beweging alleen de kleurwissel.

## [1.25.1] - 2026-11-12

- Ankerlinks: positie zonder de tijdelijke verschuiving van de inschuif-animatie; iets meer ruimte onder de navigatie (64px desktop, 32px mobiel).

## [1.25.0] - 2026-11-12

- Ankerlinks binnen de pagina scrollen naar het begin van het blok (label boven de kop meegerekend), met ruimte onder de vaste navigatie. Bijv. 'Wat is B Corp?' op Impact.

## [1.24.0] - 2026-11-12

- Line-up: inforegel via schuingedrukte regel, 'Naam — omschrijving' met naam vet, vervolgregels onder een gang ingesprongen, en lijsten met alleen namen (meer dan 6) compact in twee kolommen.

## [1.23.1] - 2026-11-12

- Line-up: gang-labels in navy in plaats van donkeroranje (geen nieuwe merkkleur).

## [1.23.0] - 2026-11-12

- Line-up op case-detail: menu-items met meerdere regels (Shift+Enter) krijgen een metaregel en per gang een label (Amuse, Voor, Hoofd, Dessert) naast het gerecht.
- Labels met wieber: alinea in het label zonder marge, zodat wieber en tekst op één lijn staan (o.a. oproepblok 'Jouw event').

## [1.22.0] - 2026-11-12

- Kruimelpad: op desktop 36px tot de kop (was 24px), vloeiend aflopend naar de mobiele afstand. Geldt op alle pagina's met een kruimelpad.

## [1.21.0] - 2026-11-12

- Onze aanpak, 'Onze belofte': alleen een oranje vink van 22px zonder rondje, tekst 500 en vloeiend 17→18px, rijen 13→16px (UI-design).

## [1.20.2] - 2026-11-12

- Ruimtetabel en 'Geschikt voor' vloeiend tussen mobiel en desktop volgens het UI-design: zaalnaam 17→19px, aantal 24→28px, rij-padding 14→18px, lijsttekst 17→18px. Het vinkje blijft 32×32.

## [1.20.1] - 2026-11-12

- 'Geschikt voor'-vinkje is echt vierkant (2rem × 2rem, 32 px bij standaard lettergrootte); de oude flex-basis van 24px maakte het smaller.

## [1.20.0] - 2026-11-12

- Locatiedetail, ruimtetabel zoals het UI-design: aantal in Anton (groot, navy), 'personen' klein ernaast, zaalnaam iets groter, lijn onder de kop en onder de laatste rij.
- Locatiedetail 'Geschikt voor': navy vierkantje met witte vink in plaats van een oranje rondje.

## [1.19.0] - 2026-11-12

- Pijl naast een titel (locatiekaarten, casekaarten, eventtegels) zit vast aan het laatste woord: bij lange titels valt de pijl niet meer los onder de titel.
- Locatiekaarten (Webflow-stijl): capaciteit staat onderaan de kaart, zodat die regel in elke rij op één lijn staat.

## [1.18.3] - 2026-11-12

- Stapnummers (Onze aanpak, 'This is how we roll'): geen kleurwissel meer bij hover; de rondjes en cijfers staan stil.

## [1.18.2] - 2026-11-12

- Chips (filters op Cases/Stories/Locaties en 'Ook voor' op eventtype-pagina's): bij hover navy achtergrond met witte tekst.

## [1.18.0] - 2026-11-12

- Knoppen op een donkere sectie (bijv. 'Dit kun je verwachten' op Event catering): bij hover een witte vulling met navy tekst en pijl, zoals in het UI-design. Op lichte secties blijft het navy met wit.
- FAQ: vragen klappen soepel open en dicht (hoogte en tekst lopen mee, 0,45 s), het plusje draait mee naar een kruisje en terug; in één lijst staat één vraag open.

## [1.17.0] - 2026-11-12

- Laatste losse links in het hover-systeem: terug-links (story, vacature) krijgen de lijn onder de tekst en de pijl 4px terug; deelknoppen worden oranje zoals de social-knoppen; de pijlknop van een vacaturerij keert om naar wit; belknop in het offerteformulier krijgt de lijn alleen onder het nummer; losse tekstlinks worden oranje (op donker: geel).

## [1.16.1] - 2026-11-12

- Event-type-kaarten (Event catering): bij hover groeit een lijn onder 'Meer info' (zoals bij de megamenukaarten en tekstlinks), naast de beeldzoom en de pijl.
- Cases-slider: 'Alle cases bekijken' staat op dezelfde middellijn als de teller.

## [1.16.0] - 2026-11-12

- Casekaarten: bij hover verschijnt een pijl rechts van de titel (titelkleur, geen achtergrond), samen met de beeldzoom.
- Cases-slider: na loslaten loopt de slider zacht uit naar de dichtstbijzijnde kaart (ease-out) in plaats van te verspringen.
- Knoppen in lichte secties: bij hover op de navy vulling zijn tekst en pijl wit (was lichtblauw, zelfde kleur als de sectie).

## [1.15.1] - 2026-11-12

- Footer-credit: kleinere afstand tussen "Website door" en het NorthFifty-logo; logo zelf in de verhoudingen van de NorthFifty-huisstijl (beeldmerk op kaphoogte, kleinere afstand tot het woordmerk, niet meer afgesneden).
- Homepage-quote: bedrijfsnaam zonder persoonsnaam krijgt hetzelfde gewicht als de naam.

## [1.15.0] - 2026-11-12

- Cases-slider (en andere galerijen): slepen met de muis (grab), pijlen half doorzichtig en niet klikbaar als je niet verder kunt, teller toont het bereik van de zichtbare kaarten zoals in het UI-design ("01–03 / 05").
- Homepage-quote komt uit het CMS: de case met "Quote op homepage" aan levert quote, naam, functie en bedrijf; staat er niets aan, dan verdwijnt het blok.
- Eventtegels: pijl zonder achtergrond.
- Contactlinks (telefoon, e-mail): hoverlijn alleen onder de tekst, icoon staat stil.
- Footer: klikbare tekst (menu, contact, juridisch, credit) wordt geel bij hover.

## [1.14.0] - 2026-11-12

- Blok F, beweging: één hover-systeem volgens het UI-design (schuine vulling op knoppen, groeiende lijn onder tekstlinks, pijl 4px vooruit, trage beeldzoom op kaarten, kaarten zonder beeld 6px omhoog, stapnummers oranje), inkomen bij scrollen per blok en per kaart (kort na elkaar) en tellers voor grote cijfers. Niets beweegt wat bij het laden al in beeld staat; 'minder beweging' zet alles uit.
- Cookietoestemming: bij weigeren of intrekken worden de cookies van die categorie opgeruimd (Analytisch: _ga*; Marketing: _gcl_*, _gac_*, HubSpot, _fbp).

## [1.13.0] - 2026-11-12

- Story's: het aanmeldblok in het artikel is standaard een algemene nieuwsbriefinschrijving (HubSpot-formulier Nieuwsbrief, `data-form="nieuwsbrief-story"`) en staat halverwege het artikel. Een eigen aanmeldblok uit het CMS (kop ingevuld) blijft ongewijzigd.

## [1.12.0] - 2026-11-12

- Story's: zonder datum verdwijnt het losse puntje voor de leestijd.
- Story's: zonder ingevulde leestijd schat het script die uit de artikeltekst (200 woorden per minuut, minimaal 1).

## [1.11.0] - 2026-11-12

- Delen op story's: LinkedIn-link en 'Kopieer de link' werken (met de www-URL); bij kopiëren tijdelijk de class `is-copied`.

## [1.10.0] - 2026-11-12

- SEO: FAQPage-markup (JSON-LD) op pagina's met een FAQ-blok, behalve als er al een FAQPage staat (zoals op /faq).
- Vertaalbaar: tekst die het script zelf toont volgt `<html lang>` (nl of en) via `tr(nl, en)`; data naar HubSpot blijft Nederlands.

## [1.9.0] - 2026-11-11

- Cookiebanner: overgestapt op de componenten van Consent Pro v2 (pagina /cookiebanner, in TFLU-stijl). Eigen formulierafhandeling en voorbeeldmodus verwijderd; alleen focusring, terugvaloptie en het openen van de voorkeuren via links (zonder te navigeren) blijven.

## [1.8.0] - 2026-11-11

- Cookiebanner (Finsweet Consent Pro): voorkeurenformulier wordt nooit door Webflow verstuurd, stijl voor de schakelaars, terugvaloptie zonder Consent Pro en een voorbeeldmodus met `?cookiebanner=preview`.

## [1.7.0] - 2026-11-11

- Mega-navigatie (Osmo Mega Navigation – Directional Hover): uitklappanelen op desktop met hover-intent, richting-animatie en toetsenbordbediening; taalkeuze-dropdown; mobiel burgermenu met schuifpanelen, terugknop en scroll-lock. GSAP 3.13 wordt alleen geladen op pagina's met `[data-menu-wrap]`.

## [1.6.0] - 2026-11-11

- Juridische pagina's: inhoudsopgave met huidige sectie, mobiel uitklapbaar ('Op deze pagina'), zoeken in de algemene voorwaarden met teller en lege melding, één artikel tegelijk open, deeplink naar `#artN` opent dat artikel.

## [1.5.5] - 2026-11-11

- Formulieren: `data-hs-subscribe` geeft nieuwsbrieftoestemming mee zonder vinkje (nieuwsbriefformulier).

## [1.5.4] - 2026-11-11

- Formulieren: verzendknop blijft bruikbaar als Webflow's spamcheck (Turnstile) niet laadt; wij versturen zelf naar HubSpot.

## [1.5.3] - 2026-11-11

- Formulieren: `data-hs-tracking="off"` stuurt geen pagina/UTM-velden mee (voor bestaande HubSpot-formulieren zonder die velden, zoals '6 smaken van 2026').

## [1.5.2] - 2026-11-11

- Standaard-placeholder van Webflow ("Example text") ook in kleine letters en in tekstvakken weg.

## [1.5.1] - 2026-11-11

- Formulieren: spamcheck-velden van Webflow (`cf-turnstile-response` e.d.) gaan niet mee naar HubSpot; standaard-placeholder "Example Text" verdwijnt.

## [1.5.0] - 2026-11-11

- Formulieren naar HubSpot (`form[data-hs-form]`): Webflow-formulieren worden afgevangen en naar de HubSpot Forms API gestuurd. Validatie met foutmeldingen per veld (`data-error-for`), blokken tonen bij een keuze (`data-show-if`), keuzeknoppen als radio's.
- Meegestuurd: pagina, eerste landingspagina en UTM's van het bezoek (sessie), HubSpot-cookie als die er is, nieuwsbrieftoestemming als het vinkje aan staat. `dataLayer`-event `tflu_form_submit`.
- Offerteformulier (`data-form="offerte"`): twee stappen, maand/later/jaar/datum-keuze (`data-when`, opmaak uit `data-when-templates`), samenvatting (`data-form-summary`), `?type=` kiest het type event.
- Contactformulier: `<select data-options="A|B">` vult zijn opties, `?onderwerp=` kiest een onderwerp.

## [1.4.0] - 2026-11-11

- Galerij/slider: optionele voortgangsbalk (`data-gallery-bar`) en teller (`data-gallery-count`, "01 / 05"). Gebruikt door de CMS-gestuurde cases-slider op Home en Event catering.

## [1.3.0] - 2026-11-11

- FAQ-overzicht (`data-faq-index`): vragen per onderwerp gegroepeerd onder een h2, zoeken, onderwerp-knoppen met aantallen, lege staat en `?onderwerp=` in de url. Voegt FAQPage-structured data toe.

## [1.2.1] - 2026-11-11

- FAQ: links naar de pagina waar je al bent verdwijnen uit de antwoorden (bijv. "Bekijk alle locaties" op /locaties), zoals in het UI-design.

## [1.2.0] - 2026-11-11

- Filters: meerdere groepen tegelijk (EN) via `data-filter-field`, en bereik-filters (`data-filter-range` met `data-filter-min` / `data-filter-max`) voor Locaties.
- Komma-tekst als lijst met vinkjes (`data-split-list`), voor "Geschikt voor" op locatie-pagina's.

## [1.1.0] - 2026-11-11

Eerste versie die Webflow laadt. Vervangt de losse inline scripts op de pagina's.

- Filter + meer laden voor Cases en Stories (`data-filter-*`), inclusief `?type=` in de url.
- Horizontale galerij met pijltjes op case-pagina's (`data-gallery-*`).
- Webflow-links met `type="button"` krijgen `role="button"` en werken met toetsenbord.
- Datums `dd.mm.jjjj` worden `dd-mm-jjjj` (`data-date`).
- Eerste FAQ-vraag staat open (`data-faq-list`).
- Offerte-links geven het eventtype mee (`data-offerte-type`).

## [Unreleased]

- Mega-menu (Osmo Mega Navigation + TFLU-uitbreidingen).
- Scroll-animaties en tellers met GSAP.
