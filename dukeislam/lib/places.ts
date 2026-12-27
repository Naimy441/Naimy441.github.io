import campus from "@/data/campus-places.json";
import type { DiningVenue } from "./types";

export type BuildingId = keyof typeof campus;

/** A real Google Maps listing, by the two halves of its feature id. */
interface Listing {
  name: string;
  id: [string, string];
}

const at = (name: string, a: string, b: string): Listing => ({ name, id: [a, b] });

const BRODHEAD = at("Brodhead Center", "89ace6afe8e0e835", "9ce8250fe14dac3f");
const CML = at("Duke University Center for Muslim Life", "89ace4046e182ba9", "1a789cd12a68de0d");
const MCCLENDON = at("McClendon Tower", "89ace6a586642c7f", "819a7baa1192710a");

/** Spots without a listing of their own use their building's. */
const VENUES: Record<string, Listing> = {
  "ginger-soy": at("Ginger + Soy", "89ace6afe8defc25", "a6a3614886f971d2"),
  "tandoor-indian-cuisine": at("Tandoor", "89ace6afe62717fb", "2a36ad15cd080521"),
  "il-forno": at("IL Forno Italian Kitchen", "89ace6afe57150e5", "fd444cfd13babe24"),
  sazon: BRODHEAD,
  "the-skillet": BRODHEAD,
  "the-farmstead": BRODHEAD,
  sprout: BRODHEAD,
  "cafe-brodhead": at("Duke Cafe - BrodHead Center", "89ace773dc73c27f", "2a3003f72d498a58"),
  "jbs-roast-chops": at("JBs Roast & Chops", "89ace70008ba6a31", "89d08ba0d9ab9d08"),
  "the-chefs-kitchen": at("The Chef's Kitchen", "89ace7001189d69f", "5b20329d021151d6"),
  gyotaku: at("Gyotaku", "89ace7002f57aebb", "65bc36c20671e995"),
  "the-devils-krafthouse": at("Devil's Krafthouse", "89ace6afe458976b", "f90d994ec376024c"),
  "its-thyme": at("It’s Thyme", "89ace78da25ea74b", "d0e3fe301aee6609"),
  "gothic-grill": at("Gothic Grill", "89ace74e0a6b4f9d", "c5616423d59ef26c"),
  mcdonalds: at("McDonald's", "89ace6b016eaaaab", "1ff11c7b761734df"),
  "beyu-blue": at("Beyu Blue", "89ace79f6e0a87ef", "cfb760d913b3dff9"),
  marketplace: at("Marketplace", "89ace5000ef879b3", "7032105455d15164"),
  // Same building as Marketplace
  "trinity-cafe": at("Marketplace", "89ace5000ef879b3", "7032105455d15164"),
  "saladalia-perk": at("Saladelia - Perkins Library", "89ace6afb51f279f", "9d49c079e14167ef"),
  "sanford-deli": at("Saladelia - Sanford School", "89ace6ba6ec4a969", "69cd33d84e7a236a"),
  "zwelis-cafe": at("Zweli’s Cafe at Duke Divinity", "89ace71d113305b7", "6392b68ae83d6a17"),
  twinnies: at("Twinnie's", "89ace7f5a6a0927d", "550674907b318c67"),
  "cafe-duke-law": at("Duke University School of Law", "89ace6ba0567bc1d", "3e2dbb73450f4cae"),
  "bella-union": at("Bella Union", "89ace75a6739e517", "d3451049d11591db"),
  pitchforks: at("Pitchforks", "89ace705ef995025", "056c00c7c52d6de8"),
  "sub-central": at("Sub Central", "89ace70057c60d5f", "0453bb4eb3ca3210"),
  panera: at("Panera Bread", "89ace79a7b344987", "7098493531cfb55c"),
  "the-commons": at("The Commons", "89ace7005270ff59", "df33cc0fe4e18d0e"),
  "red-mango": at("Red Mango", "89ace6b04422cd4f", "80b6bffbc8d13814"),
  "bseisu-coffee-bar": at("Bseisu Coffee Bar", "89ace77831b3107d", "a6c9f9e9dd95d3bf"),
  "gardens-cafe": at("Sarah P. Duke Gardens", "89ace6a92fb906a5", "51bc1f0d3f8e19ee"),
  "nasher-cafe": at("Nasher Cafe", "89ace402a4768e9d", "9e52ebb5a8972bb9"),
  "cafe-300": at("Cafe 300", "89ace59cccd17f17", "e4a3ce897ff6bbaa"),
  "freeman-cafe": at("Freeman Center for Jewish Life", "89ace4048e2fcfc3", "04f21f74284ee042"),
};

/** Duke's building numbers in the venue data -> outlines on our map. */
const BUILDINGS: Record<number, BuildingId> = {
  35: "brodhead",
  96: "bryan",
  201: "east-union",
  392: "perkins",
  202: "sanford",
  335: "divinity",
  101: "twinnies",
  330: "law",
  184: "mcclendon",
  129: "freeman",
  // Ours: Duke's data has no number for these
  9001: "wilson",
  9002: "wilkinson",
  9003: "gardens",
  9004: "nasher",
  9005: "swift-300",
};

export const venueBuilding = (v: DiningVenue): BuildingId => BUILDINGS[v.buildingId];

/** [lng, lat] of a building's middle */
export const buildingAt = (id: BuildingId) => campus[id].at as [number, number];
export const buildingCard = (id: BuildingId) => campus[id];

/** Google's place id is its feature id, packed into bytes. */
function placeId({ id }: Listing): string {
  const half = (hex: string) => (hex.match(/../g) ?? []).reverse().map((b) => parseInt(b, 16));
  const bytes = [0x0a, 0x12, 0x09, ...half(id[0]), 0x11, ...half(id[1])];
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export interface MapLinks {
  /** Walking directions from wherever the person is */
  walk: string;
  /** The place's own page */
  page: string;
}

function links(l: Listing): MapLinks {
  const dir = new URLSearchParams({
    api: "1",
    destination: `${l.name}, Duke University, Durham, NC`,
    destination_place_id: placeId(l),
    travelmode: "walking",
  });
  return {
    walk: `https://www.google.com/maps/dir/?${dir}`,
    page: `https://www.google.com/maps?cid=${BigInt(`0x${l.id[1]}`)}`,
  };
}

export const venueLinks = (id: string): MapLinks => links(VENUES[id] ?? BRODHEAD);

export interface PrayerPlace {
  id: "cml" | "mcclendon";
  name: string;
  where: string;
  building: BuildingId;
  links: MapLinks;
  logo?: string;
  /** Puts its name over the pin: the two are close enough to collide */
  nameAbove?: boolean;
}

export const PRAYER_PLACES: PrayerPlace[] = [
  {
    id: "cml",
    name: "Center for Muslim Life",
    where: "Few Quad, House GG",
    building: "few-gg",
    links: links(CML),
    logo: "/images/cml-logo.webp",
    nameAbove: true,
  },
  {
    id: "mcclendon",
    name: "McClendon Tower",
    where: "Keohane Quad, 5th floor",
    building: "mcclendon",
    links: links(MCCLENDON),
  },
];

/** The prayer place an event's location is talking about, if it is one. */
export function prayerPlaceFor(location: string): PrayerPlace | null {
  const id = /mcclendon/i.test(location)
    ? "mcclendon"
    : /center for muslim life|few gg|house gg/i.test(location)
      ? "cml"
      : null;
  return PRAYER_PLACES.find((p) => p.id === id) ?? null;
}
