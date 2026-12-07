import { assignZone, getZoneAttractions, scoreCandidate, calcTravelTime, getVisitDuration } from './src/lib/itineraryEngine.js';

// Load attractions manually
const fs = await import('fs');
const content = fs.readFileSync('./src/data/attractions.js', 'utf-8');

// Extract the attractions array - simple regex
const match = content.match(/export const attractions = \[([\s\S]*?)\]\]/);
if (!match) { console.log("Could not parse attractions"); process.exit(0); }

const attrContent = match[1];
const ids = attrContent.match(/"id": "([^"]+)"/g);
const names = attrContent.match(/"name": "([^"]+)"/g);
const cats = attrContent.match(/"category": "([^"]+)"/g);
const durs = attrContent.match(/"duration": (\d+)/g);
const fees = attrContent.match(/"fee": (-?\d+)/g);
const lats = attrContent.match(/"lat": (-?[\d.]+)/g);
const lngs = attrContent.match(/"lng": (-?[\d.]+)/g);

if (!ids) { console.log("No IDs found"); process.exit(0); }

console.log("=== Testing Zone Assignment ===\n");

for (let i = 0; i < Math.min(ids.length, 20); i++) {
  const id = ids[i].replace(/"/g, "").replace(/"/g, "");
  const name = (names[i] || "").replace(/"/g, "").replace(/"/g, "");
  const cat = (cats[i] || "").replace(/"/g, "").replace(/"/g, "");
  const dur = (durs[i] || "0").replace(/"/g, "").replace(/"/g, "");
  const fee = (fees[i] || "0").replace(/"/g, "").replace(/"/g, "");
  const lat = parseFloat((lats[i] || "0").replace(/"/g, "").replace(/"/g, ""));
  const lng = parseFloat((lngs[i] || "0").replace(/"/g, "").replace(/"/g, ""));

  const zone = assignZone({ id, name, category: cat, duration: parseInt(dur), fee: parseInt(fee), lat, lng });
  console.log(`${name}: zone=${zone}, lat=${lat}, lng=${lng}`);
}

// Test zone candidates for Fort Kochi
console.log("\n=== Fort Kochi Zone Candidates ===\n");
const allAttrs = [{ id: "test", name: "test", category: "test", duration: 60, fee: 0, lat: 9.966, lng: 76.243 }];
const fk = getZoneAttractions("fort-kochi", allAttrs);
console.log(`Fort Kochi candidates: ${fk.length}`);

// Test the day itinerary generation with manual inputs
console.log("\n=== Testing generateDayItinerary ===\n");

// Manually set up the parameters like generateItinerary would
const dayIdx = 0;
const startDate = "2025-01-15";
const hotelLatLng = { lat: 9.966, lng: 76.243 }; // Princess Street area
const zoneId = "fort-kochi";
const candidates = [{ id: "kochi-st-francis", name: "St Francis Church", destination: "Fort Kochi", state: "Kerala", category: "Heritage", duration: 40, fee: 0, lat: 9.9658, lng: 76.2408, summary: "Test" }];

try {
  const result = generateDayItinerary(dayIdx, startDate, hotelLatLng, zoneId, candidates, {
    travellers: 2,
    interests: ['architecture', 'photography', 'museums', 'heritage', 'cafés'],
    pace: "balanced",
    maxHours: 10,
    maxPlaces: 6,
    budgetPerPerson: 8333,
  });
  console.log("Result:", JSON.stringify(result, null, 2).substring(0, 500));
} catch (e) {
  console.error("Error:", e.message);
}