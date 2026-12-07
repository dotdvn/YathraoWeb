import { generateItinerary } from './src/lib/itineraryEngine.js';

const result = generateItinerary({
  startDate: '2025-01-16',
  endDate: '2025-01-16',
  hotelId: null,
  travellers: 2,
  budget: 50000,
  interests: ['architecture', 'photography', 'museums', 'heritage', 'cafés'],
  pace: 'balanced',
  arrivalStation: null,
  departureStation: null,
  checkIn: '2025-01-16',
  checkOut: '2025-01-17',
  maxPlaces: 6,
});

console.log('Day 1 (Zone: ' + result.days[0]?.zoneName + '): ' + result.days[0]?.stops.length + ' stops');
if (result.days[0]?.stops.length > 0) {
  result.days[0].stops.forEach((st, i) => console.log('  ' + (i+1) + '. ' + st.name + ' (' + st.duration + ' min)'));
} else {
  console.log('  No stops generated');
  console.log('  Summary:', result.days[0]?.summary);
  console.log('  Validation:', JSON.stringify(result.days[0]?.validation));
}
