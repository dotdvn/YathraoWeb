/**
 * Intercity transport guidance.
 *
 * No timetable, seat availability or fare is invented here. The app has no live
 * rail/bus/flight provider connected, so every duration is a planning estimate
 * computed from the straight-line distance, and every price is `null`. The links
 * open the provider's own search page where the traveller can see real times.
 */
import { haversineKm } from "../lib/format";

export const transportCities = [
  {
    slug: "thiruvalla",
    name: "Thiruvalla",
    state: "Kerala",
    lat: 9.3856,
    lng: 76.5745,
    rail: [
      {
        name: "Thiruvalla (TRVL)",
        code: "TRVL",
        note: "Most Kerala trains stop here; a few long-distance services skip it.",
      },
    ],
    air: { name: "Cochin International (COK)", code: "COK", distanceKm: 120 },
    note: "Thiruvalla is a rail town. For a Fort Kochi trip the train to Ernakulam is usually the simplest start.",
  },
  {
    slug: "fort-kochi",
    name: "Fort Kochi",
    state: "Kerala",
    lat: 9.9658,
    lng: 76.2422,
    rail: [
      {
        name: "Ernakulam Junction (ERS)",
        code: "ERS",
        note: "The main Kochi station. Do not confuse it with Ernakulam Town (ERN) — they are different stations.",
      },
    ],
    air: { name: "Cochin International (COK)", code: "COK", distanceKm: 38 },
    note: "From Ernakulam, the Water Metro or a ferry to Fort Kochi is the nicest arrival and the cheapest.",
  },
  {
    slug: "munnar",
    name: "Munnar",
    state: "Kerala",
    lat: 10.0889,
    lng: 77.0595,
    rail: null,
    air: { name: "Cochin International (COK)", code: "COK", distanceKm: 110 },
    note: "There is no railway to Munnar. The last stretch is by road from Aluva or Kochi airport.",
  },
  {
    slug: "wayanad",
    name: "Wayanad",
    state: "Kerala",
    lat: 11.6103,
    lng: 76.0827,
    rail: [
      {
        name: "Kozhikode (CLT)",
        code: "CLT",
        note: "The usual railhead for Wayanad; the hill road from here takes about three hours.",
      },
    ],
    air: { name: "Kozhikode (CCJ)", code: "CCJ", distanceKm: 100 },
    note: "Kalpetta is the usual base. Night driving on the ghat road is slow — arrive before dark.",
  },
  {
    slug: "varkala",
    name: "Varkala",
    state: "Kerala",
    lat: 8.7379,
    lng: 76.7163,
    rail: [
      {
        name: "Varkala Sivagiri (VAK)",
        code: "VAK",
        note: "About 3 km from the cliff; an auto is the simplest way up with bags.",
      },
    ],
    air: { name: "Thiruvananthapuram (TRV)", code: "TRV", distanceKm: 45 },
    note: "Trains from Kochi take about three hours and are the standard way here.",
  },
  {
    slug: "alappuzha",
    name: "Alappuzha",
    state: "Kerala",
    lat: 9.4981,
    lng: 76.3388,
    rail: [
      {
        name: "Alappuzha (ALLP)",
        code: "ALLP",
        note: "The station is a short auto ride from the boat jetty.",
      },
    ],
    air: { name: "Cochin International (COK)", code: "COK", distanceKm: 85 },
    note: "The public ferry to Kottayam is the slow, cheap way to see the backwaters.",
  },
  {
    slug: "bengaluru",
    name: "Bengaluru",
    state: "Karnataka",
    lat: 12.9716,
    lng: 77.5946,
    rail: [
      {
        name: "KSR Bengaluru City (SBC)",
        code: "SBC",
        note: "The main city station. Yeshwantpur (YPR) and Cantonment (BNC) are separate stations.",
      },
    ],
    air: { name: "Kempegowda International (BLR)", code: "BLR", distanceKm: 35 },
    note: "The airport is far north of the city; the airport bus is much cheaper than a taxi.",
  },
  {
    slug: "goa",
    name: "Goa",
    state: "Goa",
    lat: 15.01,
    lng: 74.0232,
    rail: [
      {
        name: "Madgaon (MAO)",
        code: "MAO",
        note: "The main south Goa station. Thivim (THVM) is better for the north.",
      },
    ],
    air: { name: "Dabolim (GOI) / Mopa (GOX)", code: "GOI", distanceKm: 30 },
    note: "South Goa is best with a scooter; taxis are expensive and often fixed-rate.",
  },
  {
    slug: "kochi",
    name: "Kochi",
    state: "Kerala",
    lat: 9.9312,
    lng: 76.2673,
    rail: [
      {
        name: "Ernakulam Junction (ERS)",
        code: "ERS",
        note: "Main station for long-distance trains.",
      },
      {
        name: "Ernakulam Town (ERN)",
        code: "ERN",
        note: "A different station — check your ticket before you book an auto.",
      },
    ],
    air: { name: "Cochin International (COK)", code: "COK", distanceKm: 28 },
    note: "Kochi has two main stations and one airport. The Water Metro connects several of them.",
  },
  {
    slug: "coimbatore",
    name: "Coimbatore",
    state: "Tamil Nadu",
    lat: 11.0168,
    lng: 76.9558,
    rail: [
      {
        name: "Coimbatore Junction (CBE)",
        code: "CBE",
        note: "The railhead most people use before the drive up to Munnar.",
      },
    ],
    air: { name: "Coimbatore International (CJB)", code: "CJB", distanceKm: 11 },
    note: "Useful for Munnar and Wayanad when Kochi flights are expensive.",
  },
];

export const transportCityBySlug = (slug) =>
  transportCities.find((city) => city.slug === slug) || null;

export const transportCityByName = (name) => {
  const needle = String(name || "").trim().toLowerCase();
  return (
    transportCities.find((city) => city.name.toLowerCase() === needle) ||
    transportCities.find((city) => needle.includes(city.name.toLowerCase())) ||
    null
  );
};

const MODE_LABEL = {
  train: "Train",
  bus: "Bus",
  flight: "Flight",
  ferry: "Ferry",
};

const searchUrl = (mode, from, to) => {
  if (mode === "train") return "https://www.irctc.co.in/nget/train-search";
  if (mode === "bus") return "https://www.redbus.in/";
  if (mode === "flight") {
    return `https://www.google.com/travel/flights?q=${encodeURIComponent(
      `flights from ${from.name} to ${to.name}`,
    )}`;
  }
  return `https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lng}&destination=${to.lat},${to.lng}&travelmode=transit`;
};

/**
 * Estimated options for a pair of cities. The distance is real (haversine), the
 * durations are planning estimates from average speeds, and prices are never
 * filled in because no fare provider is connected.
 */
export function transportOptions(fromSlug, toSlug) {
  const from = transportCityBySlug(fromSlug);
  const to = transportCityBySlug(toSlug);
  if (!from || !to || from.slug === to.slug) return [];
  const km = haversineKm(from, to);
  const distanceKm = Math.round(km * 10) / 10;

  const options = [];
  const base = {
    from,
    to,
    distanceKm,
    price: null,
    priceStatus: "unavailable",
    durationStatus: "estimated",
    bookingStatus: "external_search",
    availabilityStatus: "unverified",
  };

  if (from.rail && to.rail) {
    options.push({
      ...base,
      id: `train-${from.slug}-${to.slug}`,
      mode: "train",
      label: MODE_LABEL.train,
      estimateMins: Math.round((km / 55) * 60 + 30),
      fromPoint: from.rail[0],
      toPoint: to.rail[0],
      bookingUrl: searchUrl("train", from, to),
      why: "Kerala and Karnataka are well connected by rail; book early for sleeper class.",
    });
  }

  options.push({
    ...base,
    id: `bus-${from.slug}-${to.slug}`,
    mode: "bus",
    label: MODE_LABEL.bus,
    estimateMins: Math.round(((km * 1.25) / 42) * 60 + 20),
    fromPoint: { name: `${from.name} bus stand`, code: null, note: "Ask at the stand; private and KSRTC services differ." },
    toPoint: { name: `${to.name} bus stand`, code: null, note: "Confirm which stand before boarding." },
    bookingUrl: searchUrl("bus", from, to),
    why: "Usually the cheapest option and the most frequent; the slowest over long distances.",
  });

  if (km > 350) {
    const airportFrom = from.air;
    const airportTo = to.air;
    if (airportFrom && airportTo) {
      options.push({
        ...base,
        id: `flight-${from.slug}-${to.slug}`,
        mode: "flight",
        label: MODE_LABEL.flight,
        estimateMins: Math.round((km / 650) * 60 + 180),
        fromPoint: { name: airportFrom.name, code: airportFrom.code, note: `${airportFrom.distanceKm} km from ${from.name}` },
        toPoint: { name: airportTo.name, code: airportTo.code, note: `${airportTo.distanceKm} km from ${to.name}` },
        bookingUrl: searchUrl("flight", from, to),
        why: "Worth it only for long hops; add the airport transfer time before comparing.",
      });
    }
  }

  return options;
}

/** Kochi's public ferries and Water Metro, as a local option with no timetable. */
export const kochiLocalBoats = [
  {
    id: "boat-ernakulam-fortkochi",
    from: "Ernakulam (Main Boat Jetty)",
    to: "Fort Kochi",
    status: "estimated",
    note: "The public ferry is the classic arrival. Frequency changes through the day — check at the jetty.",
    bookingUrl: "https://www.google.com/maps/search/?api=1&query=Ernakulam+Boat+Jetty",
  },
  {
    id: "boat-fortkochi-mattancherry",
    from: "Fort Kochi",
    to: "Mattancherry",
    status: "estimated",
    note: "A short crossing across the harbour, or a 15-minute auto around the water.",
    bookingUrl: "https://www.google.com/maps/dir/?api=1&origin=Fort+Kochi&destination=Mattancherry&travelmode=transit",
  },
];
