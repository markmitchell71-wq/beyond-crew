import { useState } from "react";
import {
  Plus,
  Check,
  PartyPopper,
  Ticket,
  Compass,
  BookOpen,
} from "lucide-react";
export const guide = "https://getready.myvacaya.com/caribbean-cruise-2027/";
const links: Record<number, string> = {
  "39": "https://www.myvacaya.com/offer/airline-discounts/",
  "40": "https://www.celebritycruises.com/things-to-do-onboard/onboard-packages/beverage-packages",
  "42": "https://apps.apple.com/us/app/celebrity-cruises/id1313008863",
  "43": "https://play.google.com/store/apps/details?id=com.rccl.celebrity",
  "44": "https://www.myvacaya.com/wp-content/uploads/2021/11/CEL-OLCI-Mobile-Check-in-User-Guide.pdf",
  "45": "https://www.celebritycruises.com/booked",
  "52": "https://www.celebritycruises.com/account/cruise-planner/category/food/product/BY_BLUOLUNCH?bookingId=anonymous&sailDate=20270214&shipCode=BY",
  "53": "https://mailchi.mp/9e41f9cc2ed0/2027-caribbean-cruise-booking-numbers-update",
  "54": "https://mailchi.mp/1bff26065763/2027-caribbean-cruise-important-updates",
  "57": "https://mailchi.mp/78b7dd9f8701/2027-caribbean-cruise-party-themes",
  "69": "https://www.myvacaya.com/discover/giving-back/",
  "77": "https://www.celebritycruises.com/content/dam/celebrity/pdf/CEL-Special-Needs-Form-Revised-062221.pdf",
};
const anchors =
  "AIRLINEDISCOUNTS CHECKINGINONLINEANDBOOKINGYOURCRUISEEXTRAS DOCUMENTATIONREQUIREMENTS GETTINGTOBEYONDONFEBRUARY14 ONLINEBINGOCARDSALES PREANDPOSTCRUISEHOTELS BEDS BEVERAGEPACKAGES CAPTAINSCLUBBENEFITS CAVIARANDVEUVE CELLULARSERVICESATSEA CLOTHINGOPTIONALSUNDECK CURRENCY DRESSCODE ENTERTAINMENTPREVIEW GRATUITIES INTERNETACCESS LANYARDS LUGGAGEHANDLING&ISSUES MEDICALSERVICES MEETUPS PARTYTHEMES PHONESERVICES PHOTOGRAPHYANDVIDEOGRAPHYONBOARD PORTADDRESSES PROHIBITEDITEMS REACHOUT REDLIGHTDISTRICTWETANDWILD SINGLEANDSOLOTRAVELERS SMOKINGPOLICY SPECIALNEEDS THERMALSUITE TRANSCENDVACAYANS UPDATEDITINERARY VACAYAHOSPITALITYDESK EMAILARCHIVE MARKETPLACE".split(
    " ",
  );
const labels =
  "Flight discounts|Check-in & extras|Travel documents|Getting to the ship|Bingo cards|Hotels|Bed setup|Drink packages|Captain’s Club|Caviar & Veuve|Cell service|Clothing-optional deck|Currency|Dress code|Entertainment|Gratuities|Wi-Fi|Lanyards|Luggage|Medical services|Meetups|Party themes|Phone calls|Photo & video rules|Port addresses|Prohibited items|ReachOUT|Red Light District|Solo travelers|Smoking policy|Special requests|Thermal suite|Transcend events|Updated route|Hospitality desk|Email archive|Marketplace|Airline offers|Compare packages||iPhone app|Android app|Check-in PDF|Celebrity planner|||||||Reserve brunch|Booking number update|Pre-sail email|||Party preview".split(
    "|",
  );
labels[67] = "Giving back";
labels[75] = "Special needs form";
function refs(...ids: number[]) {
  return (
    <div className="refs">
      {ids.map((i) => (
        <a
          key={i}
          href={links[i] || guide + "#" + anchors[i - 2]}
          target="_blank"
          rel="noopener noreferrer"
        >
          {labels[i - 2]}
        </a>
      ))}
    </div>
  );
}
const parties: [number, string, string][] = [
  [
    14,
    "Sail-away kickoff",
    "Catch halftime in the Grand Plaza, then hit the party. Wear your team jersey for a kickoff photo with the crew.",
  ],
  [
    15,
    "Stoplight V-Dance",
    "Meet on the dance floor and get all five of us in one traffic-light photo.",
  ],
  [
    15,
    "Haute Off the Rack",
    "Towel couture won the vote! Try a spa cape over swimwear with oversized sunglasses. Leave the ship’s towels intact.",
  ],
  [
    16,
    "Straight Up 80s",
    "Go full George Michael with aviators, denim and a white tee. Get the crew together for an ’80s album cover photo.",
  ],
  [
    17,
    "La Noche Caliente",
    "After San Juan, pull out a bright guayabera and shoes you can actually dance in.",
  ],
  [
    18,
    "Forbidden BRÜT",
    "For the house music crowd in Eden. Black, a little leather and a metallic accent will pack small.",
  ],
  [
    18,
    "Drag Me to the Club",
    "The Vixens host the other Thursday party. Bring a statement fan and something that sparkles.",
  ],
  [
    19,
    "TEN · A Diamond Celebration",
    "VACAYA turns ten. Pick one silver accessory each and take a group portrait before the dancing starts.",
  ],
  [
    20,
    "She’s a Mess V-Dance",
    "Last sunset, worst outfit wins bragging rights. Mix whatever survived the week. Bucs jersey and towel cape, anyone?",
  ],
];
type Card = [number, string, string, number[], string?];
const events: Card[] = [
  [
    14,
    "Valentine’s Dinner: Romance Is on the Menu",
    "Le Grand Bistro becomes a Parisian bistro with a Valentine’s set menu (it replaces Le Petit Chef that night). $75 plus 20% gratuity per person. In the Celebrity app: Food › Specialty Dining Restaurants – Dinner › Le Grand Bistro. The Super Bowl halftime show plays on the big screen in the Grand Plaza, just outside.",
    [3, 45],
  ],
  [
    14,
    "Super Bowl LXI on the big screen",
    "Kickoff is 6:30 PM Eastern, and this is the first Super Bowl ever played on Valentine’s Day. VACAYA is showing it on the big screen in the Grand Plaza, right outside Le Grand Bistro, so you can do the Valentine’s dinner and still catch halftime. Wear your team jersey.",
    [16],
    "6:30 PM kickoff",
  ],
  [
    15,
    "Sister Helen Holy’s bingo",
    "Pick a $49, $59 or $79 card package. In Celebrity, go to More, then Programming, then Gaming & Casino.",
    [6, 45],
    "2 PM",
  ],
  [
    18,
    "Sister Helen’s bingo farewell",
    "Her final VACAYA game costs $119. Check the party schedule before committing to a late night double feature.",
    [6, 45],
    "10 PM",
  ],
  [
    19,
    "Drag brunch in Blu",
    "VACAYA Drag Brunch, two seatings at $59 plus 20% gratuity per person. Book in the Celebrity app under Food › Specialty Dining Restaurants – Lunch › Blu, or use Reserve brunch. If it won’t book, call Celebrity at +1 844-278-9746. Our pick is 11 AM so everyone has time to get to the roast.",
    [52, 3],
    "11 AM or 1 PM",
  ],
  [
    19,
    "Roast of Sister Helen Holy",
    "Come for the stories and stay for the affectionate insults. Everyone is welcome, even without a bingo card.",
    [6],
    "2 PM",
  ],
  [
    20,
    "Mystery host bingo",
    "Meet the new host at the final game. Card packages are $49, $59 or $79. Buy ahead if you want a guaranteed seat.",
    [6, 45],
    "2 PM",
  ],
];
const picks: Card[] = [
  [
    14,
    "Recreate the crew photo",
    "Find a poolside spot before sail-away. Then get the whole crew in the frame for the sequel.",
    [25],
  ],
  [
    15,
    "Steam, soak, repeat",
    "Check the Persian Garden thermal suite passes in the Celebrity planner. For a sunny alternative, check the Deck 15 clothing-optional area.",
    [33, 13, 45],
  ],
  [
    16,
    "Puerto Plata • 8 AM to 4 PM",
    "Mountains or a lazy beach morning? Compare the port excursions together. VACAYA lists a mountain and plantation outing specifically for solo travelers.",
    [3, 45],
  ],
  [
    17,
    "San Juan • 9 AM to 6 PM",
    "Take a colorful Old San Juan photo walk and pick a lunch stop. Check the guide for specialty tours and who they’re for.",
    [3, 45],
  ],
  [
    18,
    "Philipsburg • 8 AM to 7:30 PM",
    "Make this your beach day. Compare transport, lunch and return times before the five of you pick a tour.",
    [3, 45],
  ],
  [
    19,
    "Champagne on the veranda",
    "The Caviar & Veuve Clicquot package is $200 plus a service fee. Fill in the order form waiting in your stateroom, pick a time and a spot on the ship, and hand it to your stateroom attendant. Any day works; this is our suggestion.",
    [11],
  ],
  [
    20,
    "One last sunset",
    "Meet at Sunset Bar and vote for best outfit, best dance move and the moment that deserves a repeat cruise.",
    [22, 16],
  ],
];
export function Fun({
  add,
  values,
}: {
  add: (day: number, n: string) => void;
  values: Record<string, string>;
}) {
  const [view, V] = useState(0);
  const list: Card[] =
    view === 0
      ? parties.map(([d, n, t]) => [d, n, t, [23]] as Card)
      : view === 1
        ? events
        : picks;
  return (
    <section className="fun">
      <div className="intro">
        <b>FEB 14–21 · CELEBRITY BEYOND</b>
        <h2>What’s everyone up for?</h2>
        <p>
          Pick a party, plan a shore day or put brunch to a vote. Adding a plan
          saves it to the itinerary. Book separately through Celebrity.
        </p>
        {refs(23, 57, 45)}
      </div>
      <div className="filters">
        {["Parties", "Shows & dining", "Crew ideas"].map(
          (n, i) => (
            <button key={n} aria-pressed={view === i} onClick={() => V(i)}>
              {
                [
                  <PartyPopper key="p" />,
                  <Ticket key="s" />,
                  <Compass key="c" />,
                ][i]
              }
              {n}
            </button>
          ),
        )}
      </div>
        <>
          {view === 1 && (
            <p>
              Check live availability in Celebrity’s planner. Other specialty
              restaurants (Tuscan Grille, Murano, Sushi on Five and more) can be
              pre-purchased in the Celebrity app or website before sailing; a 20%
              gratuity applies. VACAYA expects to announce the full entertainment
              lineup about a month before sailing.{" "}
              <a href={guide + "#ENTERTAINMENTPREVIEW"}>Show updates</a>
            </p>
          )}
          {view === 2 && (
            <p>
              Our suggested dates are flexible. Check the ship’s all-aboard time
              before going ashore.
            </p>
          )}
          {list.map(([d, n, t, ids, time], i) => {
            const saved = Object.entries(values).some(
              ([k, v]) =>
                k.startsWith("plan" + (d - 14) + "-") && v.includes(n),
            );
            return (
              <article key={n} className="pick">
                <div className="stamp">
                  <b>FEB</b>
                  {d}
                </div>
                <div>
                  <b className="kicker">
                    {time ||
                      (view === 2
                        ? "Crew idea"
                        : view === 0
                          ? [
                              "Game night",
                              "Color code",
                              "Towel couture",
                              "The mixtape",
                              "Latin night",
                              "House music",
                              "Vixens",
                              "Silver & sparkle",
                              "Last dance",
                            ][i]
                          : "Dinner")}
                  </b>
                  <h3>{n}</h3>
                  <p>{t}</p>
                  {refs(...ids)}
                  <button
                    className="ghost"
                    disabled={saved}
                    onClick={() => add(d - 14, (time ? time + " · " : "") + n)}
                  >
                    {saved ? <Check /> : <Plus />}
                    {saved ? "On itinerary" : "Add to itinerary"}
                  </button>
                </div>
              </article>
            );
          })}
        </>
      <p>
        Dates and prices may change. See the{" "}
        <a href={guide}>official VACAYA Get Ready guide</a> for updates.
      </p>
    </section>
  );
}

export const partyThemes = parties.map(([d, n]) => "Feb " + d + " · " + n);
export function TripPrep() {
  return (
    <section className="fun">
        <>
          <article className="pad">
            <h3>First, find your Celebrity booking number</h3>
            <p>
              Use it to browse extras. Online check-in opens December 31, 2026.
              Finish check-in and advance purchases by February 11, 2027.
            </p>
            {refs(53, 54, 42, 43, 44, 45)}
            <p>
              Roommates, compare drinks together. Online purchases apply the
              same package to both roommates, plus a 20% service fee.
            </p>
            {refs(9, 40)}
            <p>
              Watch for the entertainment preview and terminal details about 30
              days before sailing. For charter booking help, call{" "}
              <a href="tel:+18442789746">844-278-9746</a>.
            </p>
            {refs(16, 5, 37)}
          </article>
          <h3>All 37 VACAYA guide sections</h3>
          {Object.entries({
            "Getting there": [2, 39, 7, 4, 5, 26, 35, 3],
            "What to pack": [15, 19, 20, 27, 38],
            "Fun & community": [23, 16, 6, 22, 28, 69, 30, 34, 13, 29, 33],
            "Onboard essentials": [8, 9, 10, 11, 14, 17, 18, 12, 24, 25, 31],
            "Help & updates": [21, 32, 77, 36, 37],
          }).map(([n, ids]) => (
            <article key={n} className="pad">
              <h3>{n}</h3>
              {refs(...ids)}
            </article>
          ))}
        </>
    </section>
  );
}
