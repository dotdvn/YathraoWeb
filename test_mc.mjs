// Test generateDayItinerary with Mattancherry zone directly
import { generateDayItinerary } from './src/lib/itineraryEngine.js';

// Create some test candidates with Mattancherry coordinates
const testCandidates = [
  { id: 'mc-palace', name: 'Mattancherry Palace', destination: 'Mattancherry', state: 'Kerala', category: 'Palace', duration: 75, fee: 100, lat: 9.958, lng: 76.259 },
  { id: 'mc-synagogue', name: 'Paradesi Synagogue', destination: 'Mattancherry', state: 'Kerala', category: 'Heritage', duration: 45, fee: 50, lat: 9.957, lng: 76.258 },
  { id: 'mc-jain', name: 'Jain Temple', destination: 'Mattancherry', state: 'Kerala', category: 'Temple', duration: 40, fee: 0, lat: 9.956, lng: 76.257 },
  { id: 'mc-food', name: 'Malabar Cafe', destination: 'Mattancherry', state: 'Kerala', category: 'Cafe', duration: 35, fee: 0, lat: 9.955, lng: 76.256 },
];

try {
  const result = generateDayItinerary(
    0,  // dayIdx
    '2025-01-16',  // startDate
    { lat: 9.958, lng: 76.259 },  // hotelLatLng (Mattancherry center)
    'mattancherry',  // zoneId
    testCandidates,  // candidates
    {
      travellers: 2,
      interests: ['architecture', 'photography', 'museums', 'heritage', 'cafés'],
      pace: 'balanced',
      maxHours: 10,
      maxPlaces: 6,
      budgetPerPerson: 8333,
    }
  );
  console.log('Result:', JSON.stringify(result, null, 2).substring(0, 800));
} catch (e) {
  console.error('Error:', e.message);
}
