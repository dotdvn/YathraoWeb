import { generateItinerary, validateItinerary } from './src/lib/itineraryEngine.js';

// Full Fort Kochi 2-day scenario
console.log('=== FORT KOCHI 2-DAY ITINERARY ===\n');
const result = generateItinerary({
  startDate: '2025-01-15',
  endDate: '2025-01-17',
  hotelId: 'fort-kochi-heritage-house',
  travellers: 2,
  budget: 50000,
  interests: ['architecture', 'photography', 'museums', 'heritage', 'cafés'],
  pace: 'balanced',
  arrivalStation: 'Ernakulam Junction',
  departureStation: 'Ernakulam Town',
  checkIn: '2025-01-15',
  checkOut: '2025-01-18',
  maxPlaces: 6,
});

result.days.forEach((day, dIdx) => {
  console.log(`\n=== Day ${dIdx + 1} (Zone: ${day.zoneName}) ===`);
  console.log('Summary:', day.summary);
  day.stops.forEach((st, sIdx) => {
    const mealTag = st.isMealBreak ? ` (${st.mealType})` : '';
    const arrivalTag = st.arrivalMins ? ` Arrive: ${st.arrivalMins}` : '';
    const depTag = st.departureMins ? ` Depart: ${st.departureMins}` : '';
    console.log(`  ${sIdx + 1}. ${st.name} (${st.duration} min, ₹${st.fee || 0})${mealTag}${arrivalTag} ${depTag}`);
    console.log(`     Reason: ${st.reason}`);
  });
  console.log('Zone locked:', day.zoneId);
  console.log('Has validation:', day.validation ? 'yes' : 'no');
  if (day.validation) {
    console.log('Errors:', day.validation.errors);
    console.log('Warnings:', day.validation.warnings);
  }
});

console.log('\n=== VALIDATION ===');
const val = validateItinerary(result.days, 50000 * 2, 'Ernakulam Town');
console.log('Errors:', val.errors);
console.log('Warnings:', val.warnings);
console.log('Suggestions:', val.suggestions);