import fs from 'fs';
let html = fs.readFileSync('all_trips.html', 'utf8');

html = html.replace(
  '<a class="font-headline font-semibold tracking-tight text-secondary border-b-2 border-secondary pb-1" href="search.html">Trips</a>',
  '<a class="font-headline font-semibold tracking-tight text-on-surface hover:text-secondary transition-colors" href="search.html">Search Trips</a>\n        <a class="font-headline font-semibold tracking-tight text-secondary border-b-2 border-secondary pb-1" href="all_trips.html">All Trips</a>'
);
html = html.replace('<title>Executive Voyager - Trip Search</title>', '<title>Executive Voyager - All Trips</title>');

const heroStart = html.indexOf('<!-- Hero Search Section -->');
const heroEnd = html.indexOf('<!-- Search Results Section -->');
html = html.substring(0, heroStart) + `
  <section class="w-full relative py-16 px-8 flex justify-center items-center overflow-hidden bg-primary">
    <div class="relative z-10 w-full max-w-5xl flex flex-col gap-4 text-center">
      <h1 class="font-headline text-4xl md:text-5xl text-on-primary font-extrabold tracking-tight">Full Itinerary Catalog</h1>
      <p class="font-body text-xl text-primary-fixed-dim">Browse every upcoming journey in the network.</p>
    </div>
  </section>
` + html.substring(heroEnd);

const scriptStart = html.indexOf('async function searchTrips()');
const scriptEnd = html.indexOf('function renderTrips(trips)');
html = html.substring(0, scriptStart) + `
  async function loadAllTrips() {
    document.getElementById('state-initial').classList.add('hidden');
    document.getElementById('state-empty').classList.add('hidden');
    document.getElementById('state-loading').classList.remove('hidden');
    document.getElementById('results-header').classList.add('hidden');
    try {
      const res = await fetch(\`\${API}/trips/all\`);
      const data = await res.json();
      document.getElementById('state-loading').classList.add('hidden');
      if (!data.success || !data.trips || data.trips.length === 0) {
        document.getElementById('state-empty').classList.remove('hidden');
        return;
      }
      document.getElementById('results-header').classList.remove('hidden');
      document.getElementById('results-subtitle').textContent = \`Showing all \${data.trips.length} upcoming scheduled trip(s)\`;
      renderTrips(data.trips);
    } catch(err) {
      document.getElementById('state-loading').classList.add('hidden');
      showToast('Failed to fetch trips.');
    }
  }

  // Auto-load on mount instead of requiring search
  loadAllTrips();

  function renderTrips(trips)` + html.substring(scriptEnd + 'function renderTrips(trips)'.length);

html = html.replace("document.getElementById('search-date').valueAsDate = new Date();", "");
fs.writeFileSync('all_trips.html', html);
console.log("Successfully created all_trips.html");
