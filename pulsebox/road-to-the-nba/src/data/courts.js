// Venues. Each one is a parameter set for the arena builder: surface, lighting, seating, crowd and decorations.
// Phase 5 adds the rest of the roadmap's venues (see ROADMAP.md); these four are built and playable now.
export const COURTS = [
  {
    id: 'lincoln-gym', name: 'Lincoln Heights Gym', level: 'highschool', kind: 'High school gym',
    blurb: 'A small-town gym with pull-out bleachers and championship pennants.',
    surface: 'wood', wood: 'old', gloss: 0.38, apron: 2.4, apronColor: '#7a1f2b', paint: '#8a1c2b', lines: '#ffffff',
    logo: ['LH', 'LIONS', '#8a1c2b', '#f0d58c'], padColor: '#7a1f2b', stanchion: '#2a2a2a',
    walls: { color: '#cdbb9a', accent: '#7a1f2b', height: 9, distX: 19, distZ: 13 }, ceiling: '#e6e0d2',
    seating: { type: 'bleachers', rows: 7, sides: ['z+', 'z-'], density: 0.45, rowDepth: 0.75, rowRise: 0.38, start: 2.4 },
    light: { hemi: ['#fffaf0', '#8a7a60', 0.75], key: ['#fff5e6', 2.3], ambient: 0.25, exposure: 1.0, fixtures: 'fluorescent' },
    banners: [['STATE', 'CHAMPIONS', '2019'], ['REGIONAL', 'CHAMPS', '2022'], ['CONFERENCE', 'TITLE', '2024'], ['LIONS', 'PRIDE', '']],
    scoreboard: 'wall', crowdColors: ['#8a1c2b', '#f0d58c', '#ffffff', '#3b3b3b', '#2e4a7a'],
  },
  {
    id: 'westbrook-fieldhouse', name: 'Westbrook Fieldhouse', level: 'college', kind: 'College arena',
    blurb: 'A loud, traditional college arena with a packed student section.',
    surface: 'wood', wood: 'maple', gloss: 0.3, apron: 2.6, apronColor: '#0b5d3b', paint: '#0b5d3b', lines: '#ffffff',
    logo: ['W', 'STATE', '#0b5d3b', '#d9b44a'], padColor: '#0b5d3b', stanchion: '#1b1b1b',
    walls: { color: '#2a2f36', accent: '#d9b44a', height: 18, distX: 30, distZ: 26 }, ceiling: '#15181c',
    seating: { type: 'bowl', rows: 16, sides: ['z+', 'z-', 'x+', 'x-'], density: 0.85, rowDepth: 0.8, rowRise: 0.42, start: 3.2, upper: false },
    light: { hemi: ['#f4f6ff', '#40372a', 0.55], key: ['#ffffff', 2.6], ambient: 0.18, exposure: 1.05, fixtures: 'rig' },
    banners: [['NATIONAL', 'CHAMPIONS', '2011'], ['FINAL', 'FOUR', '2018'], ['CONFERENCE', 'CHAMPS', '2023']],
    scoreboard: 'center', led: true, crowdColors: ['#0b5d3b', '#d9b44a', '#ffffff', '#0b5d3b', '#1d1d1d'],
  },
  {
    id: 'harbor-arena', name: 'Harbor City Arena', level: 'pro', kind: 'Pro arena',
    blurb: 'A modern professional arena: two seating bowls, a center-hung scoreboard and LED ribbons.',
    surface: 'wood', wood: 'dark', gloss: 0.24, apron: 2.8, apronColor: '#0e2a4f', paint: '#1d6fd8', lines: '#ffffff',
    logo: ['HC', 'TIDES', '#1d6fd8', '#f4c430'], padColor: '#0e2a4f', stanchion: '#101010',
    walls: { color: '#0b0e14', accent: '#1d6fd8', height: 26, distX: 36, distZ: 31 }, ceiling: '#07090d',
    seating: { type: 'bowl', rows: 18, sides: ['z+', 'z-', 'x+', 'x-'], density: 0.92, rowDepth: 0.85, rowRise: 0.45, start: 3.4, upper: true },
    light: { hemi: ['#dfe8ff', '#1a1a22', 0.35], key: ['#ffffff', 3.0], ambient: 0.1, exposure: 1.1, fixtures: 'spots' },
    banners: [['CHAMPIONS', '2009', ''], ['CHAMPIONS', '2016', ''], ['#7', 'VANCE', ''], ['#33', 'OKAFOR', '']],
    scoreboard: 'center', led: true, crowdColors: ['#1d6fd8', '#f4c430', '#ffffff', '#151515', '#1d6fd8', '#2d2d2d'],
  },
  {
    id: 'eastside-night', name: 'Eastside Night Court', level: 'street', kind: 'Outdoor court',
    blurb: 'Blacktop under the streetlights with the city skyline behind the fence.',
    surface: 'asphalt', apron: 3, apronColor: '#1e2a36', courtColor: '#2b5d8a', paint: '#c0392b', lines: '#f2f2f2', outdoor: true,
    netColor: '#e9e9e9', stanchion: '#3a3f45',
    walls: null, sky: '#0a1020',
    seating: { type: 'standing', density: 0.6 },
    light: { hemi: ['#8fa6d6', '#202020', 0.35], key: ['#ffe2b0', 2.2], ambient: 0.12, exposure: 1.05, fixtures: 'streetlights' },
    banners: [], scoreboard: 'none', crowdColors: ['#e74c3c', '#2980b9', '#f1c40f', '#ecf0f1', '#27ae60', '#8e44ad', '#2c3e50'],
  },
];
export const courtById = id => COURTS.find(c => c.id === id) || COURTS[0];
