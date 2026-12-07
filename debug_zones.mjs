import { assignZone, getZoneAttractions } from './src/lib/itineraryEngine.js';

// Test zone assignment
const testAttractions = [
  { id: "test1", name: "Test", lat: 9.966, lng: 76.243 },
  { id: "test2", name: "Test2", lat: 9.958, lng: 76.259 },
];

testAttractions.forEach(a => {
  console.log(`${a.name}: zone = ${assignZone(a)}`);
});

// Test Fort Kochi zone attractions
const fkCandidates = getZoneAttractions("fort-kochi", require('./src/data/attractions.js').attractions);
console.log(`\nFort Kochi zone attractions: ${fkCandidates.length}`);
fkCandidates.slice(0, 5).forEach(a => {
  console.log(`  - ${a.name}: ${assignZone(a)}`);
});

// Test Mattancherry zone attractions
const mcCandidates = getZoneAttractions("mattancherry", require('./src/data/attractions.js').attractions);
console.log(`\nMattancherry zone attractions: ${mcCandidates.length}`);
mcCandidates.slice(0, 5).forEach(a => {
  console.log(`  - ${a.name}: ${assignZone(a)}`);
});