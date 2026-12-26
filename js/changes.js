// Cold Steel: versions, newest first: [number, date, title, changes]. The first entry is the version of the game.
// A new feature raises the middle number, fixes and small changes the last one. tools/pack.mjs stamp writes CHANGELOG.md from this list.
const CHANGES = [
  ['1.8.1', '2026-12-26', 'Wildfire', ['Fixed: fire spreads. Trees and huts next to a burning one now burn as well, instead of going out at once']],
  ['1.8.0', '2026-12-26', 'A Tidier Menu', ['The main menu has six entries: Continue, Campaign, Battle, Garage, Archive and Options. Everything else is one level down', 'Continue opens the campaign you played last', 'Pages show only the pages of their own group at the top', 'Back, Esc and the controller go one step up instead of to the start', 'Version numbers and this change log', 'The guide and other long windows open at the top']],
  ['1.7.1', '2026-12-26', 'No More Invisible Walls', ['Fixed: something that burned while it was cleared away could make another object invisible but still solid', 'Fixed: in an online duel the two sides could disagree about which objects still stood', 'The Windows version gets its updates from GitHub']],
  ['1.7.0', '2026-12-26', 'Twenty, Complete', ['Missions 4 to 12 of Twenty, with organs, instincts and three endings', 'Fifteen new scenes', 'Both campaigns have a placard under Campaign']],
  ['1.6.0', '2026-12-26', 'Last Stand', ['Last Stand: endless waves of xenoids, turrets and a supply shop', 'First person view from the cockpit']],
  ['1.5.0', '2026-12-26', 'Hatchling', ['Twenty, a second campaign played as a xenoid: the first three missions', 'Sixteen scenes between the campaign missions', 'An installer for RetroPie']],
  ['1.4.0', '2026-12-25', 'The Third Dimension', ['A 3D view with a turning camera, hills, craters and real light', 'Recorded sounds and menu music, weather and thunder', 'The Library: every mech, weapon, place and person', 'Zoom with the mouse wheel, keyboard commands, picture size']],
  ['1.3.0', '2026-12-25', 'Company', ['Online co-op and duels for two', 'Controllers, including Joy-Cons and the Pro Controller', 'A Windows version that updates itself']],
  ['1.2.0', '2026-12-25', 'Xenoids', ['Xenoids to fight and to play, and six missions about them', 'The Cantor, which hacks, and the Apiary, which sends drones', 'Nine kinds of weather and a field repair rig', 'Sandbox, achievements and private contracts', 'Hit rolls, damage numbers and special ammunition', 'An opening scene']],
  ['1.1.0', '2026-12-24', 'Heavy Metal', ['Experimental mechs, the Matriarch and three artillery mechs', 'Eight more campaign missions and four more kinds of ground', 'Fog of war, scoped rifles, ground units and trinkets']],
  ['1.0.0', '2026-12-24', 'First Steel', ['Mechs built section by section, the mech lab, skirmishes and a campaign of three missions']],
], VERSION = CHANGES[0][0];
