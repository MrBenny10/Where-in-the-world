import { stateDivisions } from './data/us-states.js';
import { additionalCountries } from './data/country-curriculum.js?v=world-195';

export const continents = [
  ['NA', 'North America', -104, 45, 'Look north of the narrow land bridge at Panama.', 'North America includes Canada, the United States, Mexico, Central America and the Caribbean.'],
  ['SA', 'South America', -61, -14, 'Look for the tapering landmass south of Panama.', 'Most of South America lies south of the equator. The Andes run along its western side.'],
  ['EU', 'Europe', 17, 51, 'Look west of Asia and north of the Mediterranean Sea.', 'Europe and Asia share a landmass. The Ural Mountains form part of their conventional boundary.'],
  ['AF', 'Africa', 18, 5, 'Look south of the Mediterranean Sea and west of the Indian Ocean.', 'Both the equator and the prime meridian cross Africa.'],
  ['AS', 'Asia', 94, 41, 'Look east of Europe, on the world’s largest continent.', 'Asia extends from the eastern Mediterranean to the Pacific Ocean.'],
  ['OC', 'Australian continent', 135, -24, 'Look southeast of Asia for the continent that includes mainland Australia.', 'Australia is both a country and a continent in the seven-continent model. Oceania is the broader region that also includes New Zealand and many Pacific islands.'],
  ['AN', 'Antarctica', 12, -78, 'Look for the land surrounding the South Pole.', 'Antarctica is mostly covered by ice and has no permanent resident population.'],
].map(([id, name, lon, lat, hint, fact]) => ({ id, name, lon, lat, hint, fact }));

export const oceans = [
  ['Pacific', -144, 1, 'Find the broad waters west of the Americas.', 'The Pacific is the largest ocean and also borders eastern Asia and Australia.'],
  ['Atlantic', -34, 18, 'Look between the Americas and Europe or Africa.', 'The Atlantic separates the Americas from Europe and Africa.'],
  ['Indian', 77, -22, 'Look south of India, between Africa and Australia.', 'The Indian Ocean borders eastern Africa, southern Asia and western Australia.'],
  ['Arctic', 2, 78, 'Look near the North Pole above North America and Eurasia.', 'The Arctic Ocean is the smallest of the five oceans.'],
  ['Southern', 90, -63, 'Look for the water encircling Antarctica.', 'The Southern Ocean surrounds Antarctica. A common northern boundary is 60° south.'],
].map(([id, lon, lat, hint, fact]) => ({ id, name: id + ' Ocean', lon, lat, hint, fact }));

// Country marker coordinates are approximate points inside each country.
const beginnerCountries = [
  ['CA','Canada','Ottawa','NA',-106,57,'North of the United States.','A red maple leaf between two red bands.'],
  ['US','United States','Washington, D.C.','NA',-101,38,'Between Canada and Mexico.','Red and white stripes with white stars on a blue field.'],
  ['MX','Mexico','Mexico City','NA',-102,23,'South of the United States, with coastlines on both the Pacific and the Gulf of Mexico.','Green, white and red vertical bands with an eagle in the center.'],
  ['GT','Guatemala','Guatemala City','NA',-90.4,15.5,'Just southeast of Mexico.','Blue, white and blue vertical bands with a coat of arms.'],
  ['CU','Cuba','Havana','NA',-79,22,'A long Caribbean island south of Florida.','Blue and white stripes with a red triangle and white star.'],
  ['BR','Brazil','Brasília','SA',-53,-10,'The largest country in South America.','A yellow diamond and blue globe on green.'],
  ['AR','Argentina','Buenos Aires','SA',-64,-36,'East of Chile in southern South America.','Sky-blue and white horizontal bands with a sun.'],
  ['CL','Chile','Santiago','SA',-71,-33,'A long, narrow country along the Pacific coast.','White over red, with a white star on a blue square.'],
  ['PE','Peru','Lima','SA',-75,-9,'On South America’s west coast, south of Ecuador.','Red, white and red vertical bands.'],
  ['CO','Colombia','Bogotá','SA',-73,5,'At the northwest corner of South America.','A broad yellow band above blue and red.'],
  ['GB','United Kingdom','London','EU',-2,54,'Across the English Channel from France.','Overlapping red and white crosses on blue.'],
  ['FR','France','Paris','EU',2,46,'Between Spain and Germany in western Europe.','Blue, white and red vertical bands.'],
  ['ES','Spain','Madrid','EU',-4,40,'On the Iberian Peninsula, west of France’s Mediterranean coast.','A broad yellow band between red bands, with a coat of arms.'],
  ['IT','Italy','Rome','EU',12,43,'The boot-shaped peninsula in the Mediterranean.','Green, white and red vertical bands.'],
  ['DE','Germany','Berlin','EU',10,51,'East of France and west of Poland.','Black, red and gold horizontal bands.'],
  ['GR','Greece','Athens','EU',22,39,'At the southern end of the Balkan Peninsula.','Blue and white stripes and a white cross.'],
  ['EG','Egypt','Cairo','AF',29,26,'In northeastern Africa, where the Nile reaches the Mediterranean.','Red, white and black horizontal bands with a gold eagle.'],
  ['MA','Morocco','Rabat','AF',-6,32,'At Africa’s northwestern corner, across the Strait of Gibraltar from Spain.','A green five-pointed star on red.'],
  ['NG','Nigeria','Abuja','AF',8,9,'On the Gulf of Guinea in West Africa.','Green, white and green vertical bands.'],
  ['KE','Kenya','Nairobi','AF',38,0,'On the equator in East Africa, south of Somalia.','Black, red and green bands with a shield and spears.'],
  ['ZA','South Africa','Pretoria','AF',25,-30,'At the southern end of mainland Africa.','A green Y-shape separates red, blue and black areas.'],
  ['MG','Madagascar','Antananarivo','AF',47,-20,'A large island off Africa’s southeastern coast.','A white band at the hoist beside red and green bands.'],
  ['IN','India','New Delhi','AS',79,23,'On the large peninsula south of the Himalayas.','Saffron, white and green horizontal bands with a blue wheel.'],
  ['CN','China','Beijing','AS',104,35,'In eastern Asia, south of Mongolia.','One large and four small yellow stars on red.'],
  ['JP','Japan','Tokyo','AS',138,37,'An island chain east of the Korean Peninsula.','A red circle centered on white.'],
  ['KR','South Korea','Seoul','AS',128,36,'On the southern half of the Korean Peninsula.','A red and blue circle surrounded by four black trigrams.'],
  ['TH','Thailand','Bangkok','AS',101,15,'In mainland Southeast Asia, west of Laos and Cambodia.','Five horizontal bands with a wide blue center.'],
  ['PH','Philippines','Manila','AS',122,12,'An archipelago east of Vietnam.','Blue and red bands beside a white triangle with a sun and three stars.'],
  ['VN','Vietnam','Hanoi','AS',108,15,'A long coastal country east of Laos and Cambodia.','A single yellow star on red.'],
  ['SA','Saudi Arabia','Riyadh','AS',45,24,'Occupies most of the Arabian Peninsula.','White Arabic script above a white sword on green.'],
  ['AU','Australia','Canberra','OC',134,-25,'Between the Indian and Pacific oceans, south of Indonesia.','A Union Jack and white stars on blue, including a large seven-pointed star beneath the Union Jack.'],
  ['NZ','New Zealand','Wellington','OC',172,-41,'Southeast of Australia, across the Tasman Sea.','A Union Jack and four red stars outlined in white on blue.'],
  ['PG','Papua New Guinea','Port Moresby','OC',144,-6,'On the eastern half of New Guinea, just north of Australia.','Black and red triangles with stars and a yellow bird-of-paradise.'],
  ['FJ','Fiji','Suva','OC',178,-17.8,'An island country in the South Pacific, east of Vanuatu.','A Union Jack and a shield on light blue.'],
].map(([id, name, capital, region, lon, lat, hint, flagHint]) => ({
  id, name, capital, region, lon, lat, hint, flagHint,
  capitalFact: id === 'ZA' ? 'Pretoria is the executive capital. Cape Town is the legislative capital and Bloemfontein is traditionally described as the judicial capital.' : capital + ' is the capital of ' + name + '.',
}));

export const countries = [...beginnerCountries, ...additionalCountries];

export const countryRegions = [
  ['NA', 'North America', 'mint'], ['SA', 'South America', 'peach'],
  ['EU', 'Europe', 'lilac'], ['AF', 'Africa', 'yellow'],
  ['AS', 'Asia', 'mint'], ['OC', 'Oceania', 'blue'],
];

const countryLessons = countryRegions.flatMap(([region, name, color]) => {
  const places = countries.filter(place => place.region === region).sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return Array.from({ length: Math.ceil(places.length / 5) }, (_, index) => {
    const group = places.slice(index * 5, index * 5 + 5);
    return {
      id: 'world-' + group[0].id, groupRegion: region, title: name + ' · Set ' + (index + 1),
      subtitle: group.map(place => place.name).join(', '), kind: 'region', icon: 'map', color,
      ids: group.map(place => place.id),
    };
  });
});

export const lessons = [
  { id: 'continents', title: 'The seven continents', subtitle: 'Get to know the world’s largest land areas.', kind: 'continent', icon: 'globe', color: 'mint', ids: continents.map(place => place.id) },
  { id: 'oceans', title: 'The five oceans', subtitle: 'Find the waters that connect us.', kind: 'ocean', icon: 'waves', color: 'blue', ids: oceans.map(place => place.id) },
  { id: 'countries', title: 'Countries of the world', subtitle: 'Spot familiar countries on the map.', kind: 'country', icon: 'map', color: 'peach', ids: ['CA','MX','BR','FR','EG','IN','JP','AU'] },
  { id: 'capitals', title: 'Capital cities', subtitle: 'Match countries with their capitals.', kind: 'capital', icon: 'pin', color: 'lilac', ids: ['US','BR','GB','IT','KE','CN','NZ','AU'] },
  { id: 'flags', title: 'Flags around the world', subtitle: 'Recognize colors, symbols and patterns.', kind: 'flag', icon: 'flag', color: 'yellow', ids: ['CA','US','BR','FR','JP','IN','MA','GR'] },
  ...countryRegions.map(([region, title, color]) => ({
    id: 'region-' + region, title, subtitle: 'Find countries and learn their capitals and flags.',
    kind: 'region', icon: 'map', color, ids: beginnerCountries.filter(place => place.region === region).map(place => place.id),
  })),
  ...countryLessons,
  ...stateDivisions.map(([title, ids], index) => ({
    id: 'us-states-' + index, title, ids, kind: 'state', icon: 'map', color: 'mint',
    subtitle: 'Find the states and learn their capitals.',
  })),
];

// Capital distractors are cities in the same country, including former capitals where appropriate.
export const capitalDistractors = {
  ...Object.fromEntries(additionalCountries.map(place => [place.id, place.capitalCities])),
  CA: ['Toronto', 'Vancouver', 'Montréal', 'Québec City'],
  US: ['New York City', 'Los Angeles', 'Chicago', 'Philadelphia'],
  MX: ['Guadalajara', 'Monterrey', 'Puebla', 'Mérida'],
  GT: ['Quetzaltenango', 'Escuintla', 'Cobán', 'Antigua Guatemala'],
  CU: ['Santiago de Cuba', 'Camagüey', 'Holguín', 'Santa Clara'],
  BR: ['Rio de Janeiro', 'São Paulo', 'Salvador', 'Belo Horizonte'],
  AR: ['Córdoba', 'Rosario', 'Mendoza', 'La Plata'],
  CL: ['Valparaíso', 'Concepción', 'Antofagasta', 'La Serena'],
  PE: ['Cusco', 'Arequipa', 'Trujillo', 'Chiclayo'],
  CO: ['Medellín', 'Cali', 'Cartagena', 'Barranquilla'],
  GB: ['Manchester', 'Birmingham', 'Liverpool', 'Leeds'],
  FR: ['Marseille', 'Lyon', 'Bordeaux', 'Toulouse'],
  ES: ['Barcelona', 'Valencia', 'Seville', 'Bilbao'],
  IT: ['Milan', 'Naples', 'Florence', 'Turin'],
  DE: ['Hamburg', 'Munich', 'Frankfurt', 'Bonn'],
  GR: ['Thessaloniki', 'Patras', 'Heraklion', 'Larissa'],
  EG: ['Alexandria', 'Luxor', 'Aswan', 'Port Said'],
  MA: ['Casablanca', 'Marrakesh', 'Fez', 'Tangier'],
  NG: ['Lagos', 'Kano', 'Ibadan', 'Port Harcourt'],
  KE: ['Mombasa', 'Kisumu', 'Nakuru', 'Eldoret'],
  ZA: ['Cape Town', 'Bloemfontein', 'Johannesburg', 'Durban'],
  MG: ['Toamasina', 'Antsirabe', 'Mahajanga', 'Fianarantsoa'],
  IN: ['Mumbai', 'Kolkata', 'Bengaluru', 'Chennai'],
  CN: ['Shanghai', 'Guangzhou', 'Chengdu', 'Nanjing'],
  JP: ['Osaka', 'Kyoto', 'Yokohama', 'Sapporo'],
  KR: ['Busan', 'Incheon', 'Daegu', 'Daejeon'],
  TH: ['Chiang Mai', 'Pattaya', 'Phuket City', 'Ayutthaya'],
  PH: ['Cebu City', 'Davao City', 'Quezon City', 'Iloilo City'],
  VN: ['Ho Chi Minh City', 'Da Nang', 'Hải Phòng', 'Huế'],
  SA: ['Jeddah', 'Mecca', 'Medina', 'Dammam'],
  AU: ['Sydney', 'Melbourne', 'Brisbane', 'Perth'],
  NZ: ['Auckland', 'Christchurch', 'Dunedin', 'Hamilton'],
  PG: ['Lae', 'Mount Hagen', 'Madang', 'Wewak'],
  FJ: ['Lautoka', 'Nadi', 'Labasa', 'Levuka'],
};

// Capital points are approximate city-center coordinates in longitude, latitude order.
export const capitalCoordinates = {
  ...Object.fromEntries(additionalCountries.map(place => [place.id, place.capitalPoint])),
  CA: [-75.70, 45.42], US: [-77.04, 38.91], MX: [-99.13, 19.43],
  GT: [-90.51, 14.63], CU: [-82.37, 23.11], BR: [-47.88, -15.79],
  AR: [-58.38, -34.60], CL: [-70.67, -33.45], PE: [-77.04, -12.05],
  CO: [-74.07, 4.71], GB: [-0.13, 51.51], FR: [2.35, 48.86],
  ES: [-3.70, 40.42], IT: [12.50, 41.90], DE: [13.40, 52.52],
  GR: [23.73, 37.98], EG: [31.24, 30.04], MA: [-6.83, 34.02],
  NG: [7.49, 9.06], KE: [36.82, -1.29], ZA: [28.19, -25.75],
  MG: [47.51, -18.88], IN: [77.21, 28.61], CN: [116.41, 39.90],
  JP: [139.69, 35.69], KR: [126.98, 37.57], TH: [100.50, 13.76],
  PH: [120.98, 14.60], VN: [105.83, 21.03], SA: [46.68, 24.71],
  AU: [149.13, -35.28], NZ: [174.78, -41.29], PG: [147.18, -9.44],
  FJ: [178.45, -18.14],
};
