// Every vehicle in numbers: size in metres for collisions and drawing, weight in tonnes, and how its driver behaves.
// kind: how likely the driver is to move over for a flash of your high beams.
// rest: how often the driver changes lane. bold: how small a gap is enough. late: seconds of signalling before moving.
const K = (len, wid, hgt, mass, share, o = {}) => ({ len, wid, hgt, mass, share, rest: .035, bold: .3, late: 1.1, v: 1, lean: 1, kind: .66, ...o });
export const KINDS = {
  saloon: K(4.6, 1.84, 1.44, 1.4, 16),
  hatch: K(3.95, 1.76, 1.5, 1.1, 12, { rest: .05 }),
  suv: K(4.75, 1.94, 1.78, 2, 12, { lean: 1.35 }),
  pickup: K(5.5, 2.0, 1.86, 2.2, 8, { lean: 1.25 }),
  sport: K(4.35, 1.92, 1.2, 1.35, 4, { kind: .45, rest: .09, bold: .6, v: 1.14, lean: .6 }),
  cabrio: K(4.7, 1.86, 1.66, 1.3, 3, { v: .96 }),
  taxi: K(4.75, 1.88, 1.62, 1.6, 13, { kind: .3, rest: .2, bold: .85, late: .5, v: 1.08, lean: 1.3 }),
  police: K(4.85, 1.92, 1.68, 1.8, 3, { kind: 0, rest: .02, lean: .9 }),
  van: K(5.6, 2.04, 2.45, 2.6, 7, { lean: 1.5 }),
  camper: K(6.2, 2.16, 2.95, 3.2, 2, { rest: .01, v: .92, lean: 1.8 }),
  minibus: K(5.4, 2.0, 2.2, 2.6, 3, { lean: 1.4 }),
  bus: K(11.6, 2.5, 3.1, 11, 4, { kind: .25, rest: .004, v: .92, lean: 1.2 }),
  school: K(10.4, 2.4, 3.05, 9, 2, { kind: .3, rest: .003, v: .9, lean: 1.2 }),
  box: K(7.4, 2.34, 3.25, 6, 5, { rest: .008, v: .93, lean: 1.5 }),
  tanker: K(12.6, 2.5, 3.85, 18, 2, { kind: .35, rest: .002, v: .88, lean: .9 }),
  lorry: K(15.8, 2.5, 3.95, 20, 4, { kind: .35, rest: .002, v: .89, lean: .9 }),
  bike: K(2.15, .8, 1.77, .3, 4, { kind: .85, rest: .13, bold: .9, late: .5, v: 1.16, lean: 0 }),
};
export const NAMES = Object.keys(KINDS);

// What the player can drive. turn: sideways speed; grip: how quickly the car answers; tough: how much a hit takes off.
export const RIDES = {
  sport: { name: 'Sports car', about: 'Quick and low. Drifts on command.', cruise: 1, turn: 1, grip: 1, tough: 1, drift: 1.1 },
  cabrio: { name: 'Old convertible', about: 'Heavy and calm. Takes a beating.', cruise: .94, turn: .88, grip: .82, tough: .62, drift: 1.25 },
  bike: { name: 'Motorbike', about: 'Fits between the lanes. Breaks easily.', cruise: 1.05, turn: 1.12, grip: 1.25, tough: 1.55, drift: .8 },
};
