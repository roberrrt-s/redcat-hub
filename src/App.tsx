/**
 * The RedCat hub: an index of the twelve Davilex RedCat titles.
 *
 * Each entry becomes its own repo and a folder of this site; this page is the
 * front door that links to them. Since 2026-12-24 all twelve are live: eleven
 * games, and De Knallende Komeet, the Megapack 3 bonus audio-cd.
 */

interface Title {
  naam: string;
  vak: string;
  jaar: string;
  /** Absolute or relative URL of the live port; null while still parked. */
  url: string | null;
}

interface Pack {
  naam: string;
  jaar: string;
  titels: Title[];
}

// The three 4-in-1 Megapacks, per the Nationaal Archief Educatieve Games.
const PACKS: Pack[] = [
  {
    naam: "Megapack 1", jaar: "1997",
    titels: [
      {
        naam: "De Razende Rekenrace", vak: "Race tegen Brutus en Max en oefen rekenen in de garage.", jaar: "1996",
        // The race port, from ../RedCatRazendeRekenrace.
        url: "/de-razende-rekenrace/",
      },
      {
        naam: "De Spannende Stedentocht", vak: "Zoek de kaartstukken bij elkaar in de twaalf provincies.", jaar: "1997",
        // The topography port, from ../RedCatSpannendeStedentocht.
        url: "/de-spannende-stedentocht/",
      },
      {
        naam: "De Woeste Woordenbrij", vak: "Haal je gestolen letters terug en oefen spelling.", jaar: "1996",
        // The word-maze port, from ../RedCatWoesteWoordenbrij.
        url: "/de-woeste-woordenbrij/",
      },
      {
        naam: "Het Levende Kleurboek", vak: "Een kleurboek waarvan de platen tot leven komen.", jaar: "1996",
        // The colouring-book port, from ../RedCatLevendeKleurboek.
        url: "/het-levende-kleurboek/",
      },
    ],
  },
  {
    naam: "Megapack 2", jaar: "1998",
    titels: [
      {
        naam: "De Toffe Tijdreis", vak: "Reis door de vaderlandse geschiedenis.", jaar: "1998",
        // The time-travel port, from ../RedCatToffeTijdreis.
        url: "/de-toffe-tijdreis/",
      },
      {
        naam: "Het Machtige Monumenten Mysterie", vak: "Leer Engels tussen beroemde monumenten.", jaar: "1998",
        // The English port, from ../RedCatMachtigeMonumentenMysterie.
        url: "/het-machtige-monumenten-mysterie/",
      },
      {
        naam: "De Europese Stedentocht", vak: "Topografie, nu door heel Europa.", jaar: "1998",
        // The European topography port, from ../RedCatEuropeseStedentocht.
        url: "/de-europese-stedentocht/",
      },
      {
        naam: "De Brutale Bankroof", vak: "Vlieg langs de planeten en haal de buit van Brutus en Max terug.", jaar: "1998",
        // The space shooter, from ../RedCatBrutaleBankroof.
        url: "/de-brutale-bankroof/",
      },
    ],
  },
  {
    naam: "Megapack 3", jaar: "2000",
    titels: [
      {
        naam: "De Duistere Dierendiefstal", vak: "Zoek in vijf werelddelen de gestolen dieren en breng ze thuis.", jaar: "1999",
        // The biology port, from ../RedCatDuistereDierendiefstal.
        url: "/de-duistere-dierendiefstal/",
      },
      {
        naam: "De Snelle Sommenrace", vak: "Race door Europa en rijd door het goede antwoord.", jaar: "1999",
        // The 3D kart race, from ../RedCatSnelleSommenrace.
        url: "/de-snelle-sommenrace/",
      },
      {
        naam: "De Reusachtige Letterraket", vak: "Verzamel de letterkisten en houd de raket aan de grond.", jaar: "2000",
        // The language port, from ../RedCatReusachtigeLetterraket.
        url: "/de-reusachtige-letterraket/",
      },
      {
        naam: "De Knallende Komeet", vak: "Liedjes en verhalen van RedCat, Brutus en Max — de bonus-audio-cd.", jaar: "1998",
        // The audio-cd port, from ../RedCatKnallendeKomeet.
        url: "/de-knallende-komeet/",
      },
    ],
  },
];

function Rij({ t }: { t: Title }) {
  // Year and badge are direct grid children: the list shares its column
  // tracks with every row through subgrid, so both columns align whatever a
  // row carries. Rows show the bare year; the parenthesised year is the pack
  // header's.
  const inner = (
    <>
      <span className="naam">{t.naam}</span>
      <span className="vak">{t.vak}</span>
      <time dateTime={t.jaar}>{t.jaar}</time>
      <span className={t.url ? "badge live" : "badge"}>
        {t.url ? "speelbaar" : "binnenkort"}
      </span>
    </>
  );
  return (
    <li className={t.url ? "titel live" : "titel"}>
      {t.url ? <a href={t.url}>{inner}</a> : <div>{inner}</div>}
    </li>
  );
}

export default function App() {
  return (
    <main className="hub">
      <header>
        <h1>
          <span className="red">RedCat</span> in de browser
        </h1>
        <p className="intro">
          De klassieke RedCat-spellen, stuk voor stuk nagebouwd in de
          browser, met originele graphics, origineel geluid en originele
          spelregels. Alle twaalf titels zijn speelbaar.
        </p>
      </header>

      {PACKS.map((p) => (
        <section key={p.naam} className="pack">
          <h2>
            {p.naam} <span className="pack-jaar">({p.jaar})</span>
          </h2>
          <ol className="titels">
            {p.titels.map((t) => <Rij key={t.naam} t={t} />)}
          </ol>
        </section>
      ))}

      <footer>
        <p>
          Een hobby-archiefproject. Alle spelinhoud &copy; Davilex; dit is een
          technische reconstructie uit liefde voor het origineel, gebouwd met
          een mix van Claude-, Gemini- en OpenAI-modellen.
        </p>
        <p>
          Meer over de originelen:{" "}
          <a href="https://nationaalarchiefeducatievegames.nl/">
            Nationaal Archief Educatieve Games
          </a>.
        </p>
        <p>
          Gemaakt door Robert Spier,{" "}
          <a href="https://github.com/roberrrt-s">roberrrt-s</a> op GitHub.
          Iets kapot, of anders dan vroeger?{" "}
          <a href="https://github.com/roberrrt-s/redcat-hub/issues">
            Meld het hier
          </a>.
        </p>
      </footer>
    </main>
  );
}
