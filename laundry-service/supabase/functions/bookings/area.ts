// Works out whether an address is in Springfield, nearby, or too far away. Uses the Census
// Bureau's free address lookup, which goes by the real city limits. Plenty of addresses
// that say "Springfield, MO" are outside them.
import type { Address, Area } from "./rules.ts";

const LOOKUP_URL = Deno.env.get("ADDRESS_LOOKUP_URL") ||
  "https://geocoding.geo.census.gov/geocoder/geographies/address";
const SPRINGFIELD = "2970000"; // The city's Census ID
const DOWNTOWN = { x: -93.2923, y: 37.2090 };
// How far out the surrounding area goes, in a straight line from downtown. 15 miles takes in
// Battlefield, Republic, Willard, Strafford, Rogersville, Nixa, and Ozark.
const MAX_MILES = 15;

const EMAIL = "springfieldmobilelaundry@gmail.com";

// Something to show the customer as is.
export class AddressProblem extends Error {}

type Match = {
  coordinates: { x: number; y: number };
  geographies: Record<string, { GEOID: string }[] | undefined>;
};

function milesFromDowntown({ x, y }: Match["coordinates"]): number {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const north = radians(y - DOWNTOWN.y);
  const east = radians(x - DOWNTOWN.x) * Math.cos(radians(DOWNTOWN.y));
  return Math.hypot(north, east) * 3959; // Earth's radius
}

function areaOf(match: Match): Area | "outside" {
  // Every address is in a county, so a missing one means the lookup only half worked.
  if (!match.geographies.Counties?.length) throw new Error("Address lookup: no county");
  if (match.geographies["Incorporated Places"]?.some((place) => place.GEOID === SPRINGFIELD)) return "city";
  return milesFromDowntown(match.coordinates) <= MAX_MILES ? "surrounding" : "outside";
}

async function findMatches(address: Address): Promise<Match[]> {
  const query = new URLSearchParams({
    street: address.street, zip: address.zip, state: "MO",
    benchmark: "Public_AR_Current", vintage: "Current_Current",
    layers: "Incorporated Places,Counties", format: "json",
  });
  const response = await fetch(`${LOOKUP_URL}?${query}`, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`Address lookup ${response.status}`);
  const matches = (await response.json()).result?.addressMatches;
  if (!Array.isArray(matches)) throw new Error("Address lookup: unexpected answer");
  return matches;
}

export async function findArea(address: Address): Promise<Area> {
  let areas;
  for (let attempt = 1; !areas; attempt++) {
    try {
      areas = new Set((await findMatches(address)).map(areaOf));
    } catch (problem) {
      console.error(problem);
      if (attempt === 2) {
        throw new AddressProblem("We can't check addresses right now. Please try again in a few minutes.");
      }
    }
  }

  if (areas.size === 0) {
    throw new AddressProblem(
      "We couldn't find that address. Please check the street and ZIP code, and include N, S, E, or W " +
        `if your street has one. If it's right, email us at ${EMAIL} and we'll help.`,
    );
  }
  if (areas.size > 1) {
    throw new AddressProblem("That matches more than one address. Please include N, S, E, or W in your street.");
  }
  const [area] = areas;
  if (area === "outside") {
    throw new AddressProblem("Sorry, that address is outside our service area. We serve Springfield and nearby towns.");
  }
  return area;
}
