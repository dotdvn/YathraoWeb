import { generateItinerary } from './src/lib/itineraryEngine.js';

// Force Day 1 to be Mattancherry by adjusting the zone assignment
// Actually, let's just test generateDayItinerary directly
import { generateDayItinerary } from './src/lib/itineraryEngine.js';

// Create Mattancherry candidates manually
const mcCandidates = [
  { id: 'jew-town', name: 'Jew Town & Paradesi Synagogue', destination: 'Fort Kochi', state: 'Kerala', category: 'Heritage', duration: 60, fee: 50, lat: 9.958, lng: 76.259 },
  { id: 'mc-palace', name: 'Mattancherry Palace', destination: 'Fort Kochi', state: 'Kerala', category: 'Palace', duration: 75, fee: 100, lat: 9.957, lng: 76.258 },
  { id: 'jain-temple', name: 'Jain Temple', destination: 'Fort Kochi', state: 'Kerala', category: 'Temple', duration: 40, fee: 0, lat: 9.956, lng: 76.257 },
  { id: 'folklore-museum', name: 'Folklore Museum', destination: 'Fort Kochi', state: 'Kerala', category: 'Museum', duration: 90, fee: 150, lat: 9.955, lng: 76.256 },
];

const result = generateDayItinerary(
  0,
  '2025-01-16',
  { lat: 9.958, lng: 76.259 },
  'mattancherry',
  mcCandidates,
  {
    travellers: 2,
    interests: ['architecture', 'photography', 'museums', 'heritage', 'cafés'],
    pace: 'balanced',
    maxHours: 10,
    maxPlaces: 6,
    budgetPerPerson: 8333,
  }
);

console.log('Result stops:', result.stops.length);
if (result.stops.length > 0) {
  result.stops.forEach((st, i) => console.log('  ' + (i+1) + '. ' + st.name));
} else {
  console.log('  No stops generated!');
  console.log('  Summary:', result.summary);
  console.log('  Validation:', JSON.stringify(result.validation));
}
