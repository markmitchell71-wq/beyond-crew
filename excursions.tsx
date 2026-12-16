import {
  Plane,
  Coffee,
  MapPin,
  Waves,
  Trees,
  Utensils,
  Landmark,
  Sailboat,
  GlassWater,
  Plus,
  ArrowUpRight,
  Check,
} from "lucide-react";
import { days, source } from "./data";

const pop = "https://popcruiseexcursions.com/";
const mahoDay = [
  [
    "9 AM",
    "Breakfast aboard Beyond",
    "Confirm the all-aboard deadline and compare ship time with the local clock on the SXM flight board.",
  ],
  [
    "10 AM",
    "Philipsburg boardwalk",
    "Stroll Great Bay together and pick a spot for a crew photo.",
  ],
  [
    "11:30 AM",
    "Taxi to Maho",
    "Confirm the price for five and arrange a return pickup. Allow 20–30 minutes each way in normal traffic, longer on busy days.",
  ],
  [
    "Noon",
    "Lunch at Tortuga",
    "Ask for a terrace table facing the runway. Check live arrivals and departures while you eat.",
  ],
  [
    "1 PM",
    "Watch the jets",
    "Look out to sea for low arrivals. Film takeoffs from the side and stay clear of the blast zone. Flight times can change.",
  ],
  [
    "3 PM",
    "Ride back to Philipsburg",
    "Leave earlier if traffic builds or the ship moves up the all-aboard deadline.",
  ],
  [
    "4 PM",
    "Back in town",
    "If time permits, browse Front Street or have a drink on the boardwalk. Otherwise head straight back to Beyond.",
  ],
];
const trips = [
  [
    {
      icon: Coffee,
      title: "Immersive Coffee Experience",
      type: "Keith’s pick · Celebrity",
      cost: null,
      time: "Check sailing details",
      body: "Ask for “Immersive Coffee Experience” or “Immerse Coffee at Café Yaroa.” Past guests reported different locations. Check the venue, price and return time for Beyond on Feb 16.",
      link: "https://www.celebritycruises.com/booked",
      label: "Celebrity Cruise Planner",
    },
    {
      icon: Coffee,
      title: "Coffee in the mountains",
      type: "Independent · Café del Yaroa",
      cost: 170,
      from: true,
      time: "4 hours",
      body: "Walk the family farm, see how the beans are processed and taste freshly brewed coffee. This separate AAA listing adds taxes and fees at checkout. Confirm pickup at our pier.",
      link: "https://www.aaa.com/tripcanvas/thing-to-do/coffee-and-mountains-with-personal-coffee-experience-5501146P13",
      label: "AAA Trip Canvas",
    },
    {
      icon: MapPin,
      title: "Umbrella Street & Playa Dorada",
      type: "Guided · City and beach",
      cost: 20,
      time: "Confirm duration",
      body: "Photograph the pink alley and Umbrella Street, visit San Felipe Fortress and finish at the beach. Includes a guide and transport. Sale rate for 3–5 guests, normally $25 each. Lunch extra.",
      link: pop,
      label: "POP Cruise Excursions",
    },
    {
      icon: Waves,
      title: "Malecón • Seaside stroll",
      type: "Self-guided · A flexible lunch stop",
      cost: 0,
      time: "Allow 1–2 hours",
      body: "Pick a waterfront café along the Malecón, then stroll a stretch of the beachfront boulevard. Pair it with Umbrella Street if exploring independently. Confirm the pier and agree on a pickup point with your driver. Rides and lunch are extra.",
      link: "https://www.godominicanrepublic.com/things-to-do/malecon-de-puerto-plata",
      label: "Dominican tourism guide",
    },
    {
      icon: Trees,
      title: "Damajagua waterfalls",
      type: "Active · Swim and slide",
      cost: 75,
      time: "Confirm duration",
      body: "Swim through the canyon and slide down natural rock chutes. Transport and buffet lunch included. Sale rate for 3–5 without the zipline, normally $90 each. Ask about the hike and return before paying.",
      link: pop,
      label: "POP Cruise Excursions",
    },
  ],
  [
    {
      icon: Landmark,
      title: "El Morro & San Cristóbal",
      type: "Self-guided · History",
      cost: 10,
      time: "Allow 2–3 hours",
      body: "Start with the ocean views at El Morro, then wander through Old San Juan to San Cristóbal. Keep the receipt for entry to both forts within 24 hours. Expect hills and exposed paths.",
      link: "https://www.nps.gov/saju/planyourvisit/fees.htm",
      label: "National Park Service",
    },
    {
      icon: MapPin,
      title: "Paseo de la Princesa",
      type: "Self-guided · Bay views",
      cost: 0,
      time: "Allow 45–60 min",
      body: "Follow the waterfront promenade past the fountains to the historic San Juan Gate. Pause for a group photo with the bay behind you. Turn back for lunch or continue into the old city. A good shorter outing if the others head to both forts.",
      link: "https://www.discoverpuertorico.com/profile/paseo-de-la-princesa/8035",
      label: "Discover Puerto Rico",
    },
    {
      icon: GlassWater,
      title: "Casa BACARDÍ Legacy Tour",
      type: "Guided · Cataño",
      cost: 40,
      time: "50 min + transfers",
      body: "Hear the family story and taste the Special Reserve. Add tax and round-trip transportation across the bay. Leave time for the return ride before exploring Old San Juan.",
      link: "https://www.bacardi.com/casa-bacardi/tickets/",
      label: "Casa BACARDÍ",
    },
    {
      icon: Utensils,
      title: "Classic Old San Juan Food Tour",
      type: "Guided · Food walk",
      cost: 165,
      time: "3 hours + check-in",
      body: "Make lunch a walking tour of local flavors and the old city. Arrive 30 minutes early. Check the menu and allergy restrictions before booking a late-morning start.",
      link: "https://saltourspr.com/tour/classic-old-san-juan-food-tour/",
      label: "SAL Tours",
    },
  ],
  [
    {
      icon: Plane,
      title: "Maho Beach • Jets over the water",
      type: "Self-guided · Round-trip taxi for a group of five",
      cost: 19,
      time: "9 AM – 4 PM · Suggested",
      body: "Watch arrivals skim over the water. You can see takeoffs up close too, usually heading away from the beach. Try a terrace table at Tortuga for a side view. Stay clear of the airport fence and the area directly behind departing jets. Jet blast can cause serious injury.",
      link: "https://www.sxmairport.com/flight-information/sxm-flight-status",
      label: "Live SXM flights",
    },
    {
      icon: MapPin,
      title: "Marigot & Maho Beach",
      type: "Guided · Both sides of the island",
      cost: 65,
      time: "About 5 hours",
      body: "Explore French Marigot, spend time at Grand Case or Orient Beach and watch planes land at Maho. Ask how long the Maho stop lasts. Choose the self-guided option if you want to wait for a particular plane. Aim for the 9:30 AM local departure, with a planned finish around 2:30 PM.",
      link: "https://www.bernardstours.com/tours/adventure-island-tour",
      label: "Bernard’s Tours",
    },
    {
      icon: Waves,
      title: "Great Bay Beach & Boardwalk",
      type: "Self-guided · Beach day",
      cost: 0,
      time: "At your own pace",
      body: "Walk from the port toward Philipsburg, about 15 minutes to town. Swim, stroll the waterfront or shop Front Street. Beach access is free. Budget separately for loungers, shade and lunch.",
      link: "https://stmaartenboardwalk.com/great-bay-beach/",
      label: "Beach guide",
    },
    {
      icon: Sailboat,
      title: "Paradise Day Sail",
      type: "Catamaran · Snorkeling",
      cost: 145,
      time: "10 AM – 3 PM",
      body: "Sail the coast with lunch, drinks and snorkel gear included. Confirm the marina and allow time for transfers. Random Wind lists a 325 lb limit per passenger.",
      link: "https://www.randomwind.com/small-group",
      label: "Random Wind",
    },
  ],
];
export function Excursions({
  schedule,
  day,
  pick,
  locked,
  add,
  planned,
}: {
  schedule: { title: string; time: string; port: string }[];
  day: number;
  pick: (i: number) => void;
  locked: boolean;
  add: (data: object) => void;
  planned: (title: string) => boolean;
}) {
  const port = schedule[day],
    same = port.title === days[day][1];
  return (
    <div className="shore">
      <div className="title">
        <h2>Excursions</h2>
        <a href={source} target="_blank" rel="noreferrer">
          Port times ↗
        </a>
      </div>
      <div className="ports">
        {trips.map((_, i) => (
          <button
            key={i}
            aria-pressed={day === i + 2}
            onClick={() => pick(i + 2)}
          >
            <small>FEB {16 + i}</small>
            {days[i + 2][1]}
          </button>
        ))}
      </div>
      <h3>
        {same ? port.port : port.title} · {port.time}
      </h3>
      <p>
        {same
          ? "Check ship time and the all-aboard deadline before booking. Leave a buffer for the trip back."
          : "The itinerary has changed. These ideas are for the original port. Adding plans is paused."}
      </p>
      <small>
        USD per adult and for five adults at listed rates. Checked Dec 15, 2026.
        Prices and availability can change. Adding a plan invites crew RSVPs and
        makes no reservation.
      </small>
      {trips[day - 2].map(
        ({
          icon: Icon,
          title,
          type,
          cost,
          time,
          body,
          link,
          label,
          ...rest
        }) => {
          const prefix = "from" in rest ? "From " : "";
          const price =
            cost === null
              ? "Price pending"
              : cost === 0
                ? "Free entry"
                : prefix + "$" + cost + " each";
          const saved = planned(title);
          return (
            <article key={title} className="outing">
              <div className="line">
                <Icon />
                {type}
              </div>
              <h3>{title}</h3>
              <div className="rates">
                <b>{price}</b>
                {!!cost && (
                  <span>
                    {prefix}${cost * 5} for five
                  </span>
                )}
                <span>{time}</span>
              </div>
              <p>{body}</p>
              {Icon === Plane && (
                <div className="jet">
                  <b>Thursday, Feb 18 · Suggested day ashore</b>
                  <p>All times follow the ship’s clock.</p>
                  <ol className="mahoDay">
                    {mahoDay.map(([when, what, detail]) => (
                      <li key={when}>
                        <strong>{when}</strong>
                        <div>
                          <b>{what}</b>
                          <p>{detail}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                  <p>
                    <strong>Budget for five</strong> · Beach access is free. The
                    taxi chart lists $9 out and $10 back per person for 3–5
                    riders. Confirm both fares before boarding. Food, drinks and
                    tips are extra.
                  </p>
                  <div className="jetlinks">
                    {[
                      [
                        "Beach webcam",
                        "https://www.visitstmaarten.com/beaches/maho-beach/",
                      ],
                      [
                        "Taxi fares",
                        "https://www.vacationstmaarten.com/plan-your-vacation/transportation/taxi-guide-fares/",
                      ],
                      [
                        "Tortuga terrace",
                        "https://www.visitstmaarten.com/where-to-eat/tortuga-maho/",
                      ],
                      [
                        "Map",
                        "https://www.google.com/maps/search/?api=1&query=Maho+Beach+Sint+Maarten",
                      ],
                    ].map(([name, url]) => (
                      <a key={name} href={url} target="_blank" rel="noreferrer">
                        {name} ↗
                      </a>
                    ))}
                  </div>
                </div>
              )}
              <div className="actions">
                <a target="_blank" rel="noreferrer" href={link}>
                  {label} <ArrowUpRight />
                </a>
                <button
                  className="primary"
                  disabled={locked || saved || !same}
                  onClick={() =>
                    add({
                      day,
                      title,
                      link,
                      notes: [
                        price,
                        time,
                        body,
                        ...(Icon === Plane
                          ? mahoDay.map(([when, what]) => when + " " + what)
                          : []),
                      ].join(" · "),
                    })
                  }
                >
                  {saved ? (
                    <>
                      <Check />
                      On itinerary
                    </>
                  ) : (
                    <>
                      <Plus />
                      Add to plan
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        },
      )}
    </div>
  );
}
