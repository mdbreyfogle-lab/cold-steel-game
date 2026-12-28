// Cold Steel: hulls of the human-built mechs, one shape per chassis (look.hull). Looks only: guns, hit areas and size stay where mounts and look put them.
// Torso space: x forward, y to the side, z up from the waist. part(section, draw, rest) skips a lost section and leaves a stump.
const HULLS = (() => {
  const { box, limb, tube } = G, two = f => { for (const s of [-1, 1]) f(s, s < 0 ? 'LT' : 'RT'); };
  const eyes = (x, y, z, r, m) => { for (const s of [-1, 1]) box(x, s * y, z, r, r * 1.1, r, m); };
  // A ring of ribs or a rail: points joined by thin limbs.
  const rail = (P, a, b, m) => { for (let i = 1; i < P.length; i++) limb(P[i - 1], P[i], a, b, m); };
  const dome = (x, y, z, r, up, m, n = 9, tex = 0) => { tube([x, y, z], [x, y, z + up * .45], r, r * .9, m, n, tex); tube([x, y, z + up * .45], [x, y, z + up * .8], r * .9, r * .6, m, n, tex); tube([x, y, z + up * .8], [x, y, z + up], r * .6, r * .15, m, n); };
  return {
    // Jackal: a hound's snout between two engine pods.
    hound({ w, l, h, k, A, B, g, part }) {
      part('CT', () => { limb([-l * .6, 0, h * .55], [l * .2, 0, h * .55], w * .34, h * .72, A, 'p', 1.05, 1.1); limb([l * .2, 0, h * .55], [l * .95, 0, h * .3], w * .35, h * .78, A, 'p', .5, .42); limb([l * .55, 0, h * .2], [l * 1.02, 0, h * .12], w * .22, h * .2, MAT.dark, 0, .7, .8); box(-l * .62, 0, h * .35, 2, w * .24, h * .4, g); });
      part('HD', () => { limb([l * .12, 0, h * .98], [l * .6, 0, h * .72], w * .22, h * .3, g, 0, .6, .5); limb([-l * .4, 0, h * .95], [l * .14, 0, h * 1.02], w * .2, h * .3, B); });
      two((s, c) => part(c, () => { const y = s * w * .33; tube([-l * .75, y, h * .55], [-l * .1, y, h * .6], h * .22, h * .34, MAT.dark, 8, 'g', g); tube([-l * .1, y, h * .6], [l * .42, y, h * .55], h * .36, h * .24, A, 8, 0, MAT.dark); limb([-l * .55, y, h * .85], [-l * .95, y + s * 2, h * 1.35], 1.2, l * .34, B, 0, 1, .5); }));
    },
    // Carrion: a glass bubble, two struts and nothing to spare.
    bubble({ w, l, h, k, A, B, g, part }) {
      part('CT', () => { tube([0, 0, -h * .1], [0, 0, h * .3], w * .1, w * .2, MAT.dark, 7); box(-l * .1, 0, h * .2, l * .9, w * .3, h * .34, A, 'p', .8, .8); limb([-l * .4, 0, h * .5], [-l * 1.05, 0, h * 1.1], w * .1, h * .34, A, 0, .5, .4); for (const s of [-1, 1]) limb([-l * .9, 0, h * 1], [-l * 1.12, s * w * .24, h * 1.3], 1, l * .22, B, 0, 1, .6); });
      part('HD', () => { ball(l * .28, 0, h * .8, h * .52, MAT.gAmber === g ? g : g); tube([l * .02, 0, h * .8], [l * .14, 0, h * .8], h * .56, h * .58, B, 9); rail([[l * .1, 0, h * 1.38], [l * .5, 0, h * 1.32], [l * .82, 0, h * .84], [l * .6, 0, h * .3]], 1.4, 1.4, B); });
      two((s, c) => part(c, () => { limb([-l * .1, s * w * .1, h * .45], [0, s * w * .36, h * .55], 2, 2.4, MAT.dark); limb([-l * .3, s * w * .34, h * .52], [l * .3, s * w * .34, h * .52], w * .13, h * .42, A, 0, .7, .7); }));
    },
    // Flagellant: a hooded runner, all chest and no belly, with a hoop of candles.
    monk({ w, l, h, k, A, B, g, part, head }) {
      part('CT', () => { box(0, 0, -h * .12, l * .42, w * .2, h * .42, MAT.cloth); box(l * .04, 0, h * .24, l * .56, w * .3, h * .6, A, 'p', 1.15, 1.35); box(l * .36, 0, h * .3, 1.2, w * .1, h * .5, MAT.bone); limb([l * .1, 0, h * .8], [-l * .1, 0, h * 1.02], w * .32, l * .5, B, 0, .8, .8); });
      part('HD', () => { tube([l * .1, 0, h * .8], [-l * .1, 0, h * 1.75], w * .15, .4, A, 6); box(l * .3, 0, h * .92, 1.4, w * .13, h * .34, MAT.dark); eyes(l * .37, 1.1, h * 1.04, 1, g); });
      two((s, c) => part(c, () => { limb([0, s * w * .12, h * .55], [0, s * w * .42, h * .92], l * .4, h * .34, A, 0, .8, .7); for (const j of [0, 1]) { const y = s * w * (.2 + j * .17); tube([-l * .42, y, h * .9], [-l * .42, y, h * (1.5 - j * .22)], 1.2, 1, MAT.bone, 5); tube([-l * .42, y, h * (1.5 - j * .22)], [-l * .42, y, h * (1.66 - j * .22)], .9, .1, g, 5); } }));
      rail([-1, -.6, 0, .6, 1].map(i => [-l * .42, i * w * .4, h * (.9 - Math.abs(i) * .12)]), 1.4, 1.4, MAT.brass);
    },
    // Gravewasp: a flat disc with a sting of tubes at the back.
    skate({ w, l, h, k, A, B, g, part }) {
      part('CT', () => { tube([0, 0, 0], [0, 0, h * .4], w * .26, w * .4, A, 10, 'p'); tube([0, 0, h * .4], [0, 0, h * .8], w * .4, w * .2, A, 10); tube([0, 0, h * .36], [0, 0, h * .46], w * .42, w * .42, B, 10); limb([-l * .3, 0, h * .4], [-l * 1.1, 0, h * .75], w * .16, h * .4, MAT.dark, 't', .4, .4); });
      part('HD', () => { limb([l * .2, 0, h * .52], [l * .82, 0, h * .3], w * .26, h * .44, A, 0, .5, .4); limb([l * .34, 0, h * .72], [l * .72, 0, h * .48], w * .18, h * .2, g, 0, .6, .6); });
      two((s, c) => part(c, () => { limb([l * .1, s * w * .24, h * .5], [-l * .55, s * w * .5, h * .7], l * .4, h * .3, A, 0, .4, .5); }));
    },
    // Templar: a knight. Rounded cuirass, narrow waist, tassets, a cross on the chest.
    knight({ w, l, h, k, A, B, g, part, head }) {
      part('CT', () => { tube([0, 0, -h * .14], [0, 0, h * .24], w * .13, w * .15, MAT.dark, 8, 't'); for (const s of [-1, 0, 1]) limb([l * .24 - Math.abs(s) * 2, s * w * .14, h * .02], [l * .42 - Math.abs(s) * 3, s * w * .2, -h * .42], w * .13, 1.8, s ? A : B, 0, 1.1, 1); tube([0, 0, h * .18], [0, 0, h * .6], w * .17, w * .28, A, 8, 'p'); tube([0, 0, h * .6], [0, 0, h * .92], w * .28, w * .2, A, 8); limb([l * .3, 0, h * .3], [l * .5, 0, h * .66], w * .3, l * .3, A, 0, 1.1, .7); box(l * .56, 0, h * .3, 1.2, w * .05, h * .5, MAT.bone); box(l * .56, 0, h * .52, 1.2, w * .18, h * .1, MAT.bone); box(-l * .52, 0, h * .3, l * .3, w * .26, h * .55, MAT.dark, 'g'); });
      two((s, c) => part(c, () => { const y = s * w * .33; limb([0, s * w * .16, h * .6], [0, y, h * .74], l * .5, h * .42, A, 0, 1, 1); tube([-l * .3, y, h * .72], [l * .32, y, h * .72], h * .2, h * .22, B, 8); })); head(l * .08, h * .9, 1.1);
    },
    // Penitent: bent double, with a round back and arms that nearly reach the ground.
    hunch({ w, l, h, k, A, B, g, part }) {
      part('CT', () => { limb([-l * .1, 0, -h * .1], [l * .05, 0, h * .5], w * .24, l * .5, MAT.dark, 't'); ball(-l * .16, 0, h * .72, w * .23, A); for (let i = 0; i < 4; i++) tube([-l * (.62 - i * .1), 0, h * (.5 + i * .22)], [-l * (.9 - i * .16), 0, h * (.6 + i * .34)], 1.5 * k, .2, MAT.bone, 5); limb([l * .1, 0, h * .3], [l * .5, 0, h * .5], w * .3, h * .5, A, 'p', .7, .7); rail([[l * .5, -w * .16, h * .62], [l * .62, 0, h * .3], [l * .5, w * .16, h * .62]], 1.4, 1.4, MAT.metal); });
      part('HD', () => { limb([l * .22, 0, h * .76], [l * .72, 0, h * .6], w * .16, h * .36, MAT.bone, 0, .8, .8); eyes(l * .74, w * .04, h * .58, 1.5 * k, g); box(l * .7, 0, h * .42, 1.6, w * .1, h * .1, MAT.dark); });
      two((s, c) => part(c, () => { limb([-l * .1, s * w * .14, h * .8], [l * .02, s * w * .4, h * .76], l * .56, h * .46, A, 0, .8, .8); limb([-l * .12, s * w * .2, h * 1.02], [0, s * w * .42, h * .96], l * .4, 1.6, B); }));
    },
    // Harrow: two launcher boxes on a yoke, and a cockpit slung underneath like an afterthought.
    yoke({ w, l, h, k, A, B, g, part }) {
      part('CT', () => { tube([0, 0, -h * .1], [0, 0, h * .55], w * .1, w * .12, MAT.dark, 8); limb([0, -w * .34, h * .68], [0, w * .34, h * .68], l * .34, h * .26, B); limb([-l * .3, 0, h * .4], [-l * .75, 0, h * .5], w * .26, h * .5, MAT.dark, 'g', .8, .8); limb([-l * .1, 0, h * .3], [l * .35, 0, h * .24], w * .24, h * .5, A, 'p', .9, .9); });
      part('HD', () => { limb([l * .34, 0, h * .24], [l * .82, 0, h * .12], w * .22, h * .46, A, 0, .6, .5); limb([l * .42, 0, h * .44], [l * .76, 0, h * .28], w * .16, h * .18, g, 0, .7, .6); });
      two((s, c) => part(c, () => { const y = s * w * .33; box(-l * .06, y, h * .4, l * .95, w * .24, h * .72, A, 'p', 1, 1); box(l * .43, y, h * .46, 1.6, w * .2, h * .6, MAT.metal, 'o'); box(-l * .06, y, h * 1.1, l * .7, w * .16, 1.6 * k, B); limb([-l * .5, y, h * .8], [-l * .8, y, h * .62], w * .14, h * .3, MAT.dark, 0, .8, .8); }));
    },
    // Mortis: a boiler on legs with two wings of cooling plates.
    boiler({ w, l, h, k, A, B, g, part, head }) {
      part('CT', () => { tube([0, 0, -h * .1], [0, 0, h * .1], w * .16, w * .24, MAT.dark, 10); tube([0, 0, h * .1], [0, 0, h * .85], w * .25, w * .25, A, 10, 'p'); tube([0, 0, h * .85], [0, 0, h * 1.08], w * .25, w * .1, A, 10); for (const z of [.2, .72]) tube([0, 0, h * z], [0, 0, h * (z + .08)], w * .27, w * .27, B, 10); tube([w * .2, 0, h * .48], [w * .28, 0, h * .48], w * .13, w * .12, MAT.dark, 8, 0, g); });
      two((s, c) => part(c, () => { limb([-l * .1, s * w * .2, h * .55], [-l * .1, s * w * .36, h * .55], 3, 3, MAT.dark); for (let i = 0; i < 4; i++) { const a = i * .24; limb([-l * (.05 + i * .17), s * w * .3, h * (.25 + i * .06)], [-l * (.14 + i * .22), s * w * (.42 + i * .035), h * (1.2 + i * .1)], l * .13, 1.4, i & 1 ? B : MAT.metal); } })); head(l * .02, h * 1.02, .95);
    },
    // Bastion: a gate tower with a portcullis, on two stout legs.
    gate({ w, l, h, k, A, B, g, part, head }) {
      part('CT', () => { box(0, 0, -h * .16, l * .8, w * .38, h * 1.12, A, 'b', .86, .84); box(l * .4, 0, -h * .02, 2, w * .22, h * .6, MAT.dark, 't'); limb([l * .42, -w * .13, h * .6], [l * .42, w * .13, h * .6], 2.4, 2.4, B); for (const s of [-1, 1]) box(l * .41, s * w * .13, -h * .02, 2.6, 2.6, h * .62, B); box(0, 0, h * .94, l * .84, w * .4, h * .12, B); for (const x of [-.36, 0, .36]) for (const s of [-1, 1]) box(l * x, s * w * .17, h * 1.06, 3 * k, 2.6 * k, 3 * k, MAT.stone); });
      two((s, c) => part(c, () => { const y = s * w * .33; tube([0, y, -h * .05], [0, y, h * .92], w * .135, w * .12, A, 8, 'b'); tube([0, y, h * .92], [0, y, h * 1.04], w * .15, w * .15, B, 8); tube([0, y, h * 1.04], [0, y, h * 1.42], w * .13, .3, MAT.metal, 8); box(w * .12, y, h * .35, 1.4, 1.6, h * .3, g); })); head(l * .1, h * 1.02, .9);
    },
    // Gravemaker: a coffin carried lengthways, lid and all.
    coffin({ w, l, h, k, A, B, g, part, head }) {
      part('CT', () => { limb([-l * .9, 0, h * .45], [l * .15, 0, h * .5], w * .22, h * .62, A, 'p', 1.7, 1.15); limb([l * .15, 0, h * .5], [l * .75, 0, h * .42], w * .375, h * .71, A, 'p', .62, .75); limb([-l * .8, 0, h * .84], [l * .1, 0, h * .92], w * .13, 1.6, B, 0, 1.7, 1); box(-l * .05, 0, h * .9, l * .7, w * .05, 2, MAT.bone); box(l * .08, 0, h * .9, l * .14, w * .2, 2, MAT.bone); });
      part('HD', () => { box(l * .7, 0, h * .2, l * .22, w * .22, h * .46, MAT.bone, 0, .8, .8); eyes(l * .82, w * .05, h * .42, 2 * k, g); box(l * .83, 0, h * .22, 1, w * .13, h * .12, MAT.dark, 't'); });
      two((s, c) => part(c, () => { const y = s * w * .33; limb([-l * .15, s * w * .16, h * .4], [-l * .05, y, h * .5], l * .3, h * .3, MAT.dark); tube([-l * .55, y, h * .5], [l * .4, y, h * .5], h * .28, h * .3, A, 8, 0, MAT.dark); tube([-l * .3, y, h * .5], [-l * .18, y, h * .5], h * .33, h * .33, B, 8); }));
    },
    // Revenant: ribs, a spine and somebody else's shoulder.
    ribs({ w, l, h, k, A, B, g, part, head }) {
      part('CT', () => { rail([[-l * .1, 0, -h * .2], [-l * .26, 0, h * .2], [-l * .26, 0, h * .6], [-l * .1, 0, h * .95]], 4 * k, 4 * k, MAT.dark); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const z = h * (.16 + i * .2), r = w * (.17 + i * .022); rail([[-l * .26, 0, z + h * .06], [-l * .1, s * r, z + h * .04], [l * .28, s * r * .8, z - h * .02], [l * .42, s * r * .2, z - h * .06]], 2 * k, 1.7 * k, i & 1 ? A : MAT.bone); } ball(l * .02, 0, h * .46, w * .1, g); });
      two((s, c) => part(c, () => { const y = s * w * .33; if (s > 0) { box(-l * .02, y, h * .5, l * .85, w * .3, h * .5, A, 'p', .8, .7); box(-l * .02, y, h * .44, l * .9, w * .32, h * .1, MAT.rust); for (const j of [-.2, .15]) tube([l * j, y, h], [l * j, y + 3, h * 1.45], 1.6 * k, .1, MAT.bone, 5); } else { limb([-l * .1, -w * .08, h * .85], [0, y - 2, h * .72], 4.5 * k, 4 * k, MAT.metal); limb([0, y - 2, h * .72], [l * .3, y, h * .5], 3.4 * k, 3.4 * k, MAT.bone); } })); head(l * .12, h * .92, 1);
    },
    // Arbiter: a gunner's turret on a wide low carriage, prow first.
    turret({ w, l, h, k, A, B, g, part }) {
      part('CT', () => { tube([0, 0, -h * .1], [0, 0, h * .12], w * .3, w * .3, MAT.dark, 12, 't'); limb([-l * .55, 0, h * .45], [l * .2, 0, h * .45], w * .52, h * .62, A, 'p', 1, 1); limb([l * .2, 0, h * .45], [l * .95, 0, h * .24], w * .52, h * .62, A, 0, .2, .35); limb([-l * .55, 0, h * .5], [-l * .85, 0, h * .56], w * .4, h * .5, MAT.dark, 'g', .8, .8); });
      part('HD', () => { tube([-l * .12, 0, h * .74], [-l * .12, 0, h * 1.1], w * .13, w * .11, B, 8); box(w * .02, 0, h * .86, l * .12, w * .2, h * .13, g); tube([-l * .12, 0, h * 1.1], [-l * .12, 0, h * 1.2], w * .14, w * .08, A, 8); tube([-l * .3, w * .06, h * 1.1], [-l * .34, w * .06, h * 2], .8, .3, MAT.metal, 5); });
      two((s, c) => part(c, () => { const y = s * w * .33; limb([-l * .45, y, h * .5], [l * .4, y, h * .5], w * .14, h * .5, A, 0, .7, .6); limb([-l * .4, y + s * w * .09, h * .55], [l * .3, y + s * w * .07, h * .5], 1.8, h * .56, B, 0, 1, .6); }));
    },
    // Cathedral: a nave with a steep roof, a rose window and two bell towers.
    nave({ w, l, h, k, A, B, g, part, head }) {
      part('CT', () => { box(0, 0, -h * .14, l * .95, w * .34, h * .86, A, 'b', .96, .94); limb([-l * .46, 0, h * .7], [l * .46, 0, h * .7], w * .34, 2, B); for (const s of [-1, 1]) limb([0, s * w * .09, h * .9], [0, s * w * .2, h * .68], l, 2.4, MAT.metal); box(0, 0, h * .7, l * .88, w * .3, h * .4, A, 0, 1, .06); tube([l * .47, 0, h * .56], [l * .52, 0, h * .56], w * .13, w * .12, MAT.stone, 10, 0, g); box(l * .48, 0, -h * .1, 2, w * .13, h * .36, MAT.dark, 't'); for (const s of [-1, 1]) for (const x of [-.3, .1]) limb([l * x, s * w * .28, -h * .05], [l * x, s * w * .17, h * .55], 2.4 * k, 2.2 * k, MAT.stone); });
      two((s, c) => part(c, () => { const y = s * w * .33; box(0, y, -h * .05, l * .5, w * .17, h * 1.06, A, 'w', .86, .86); box(0, y, h * 1, l * .5, w * .18, h * .08, B); tube([0, y, h * 1.08], [0, y, h * 1.85], w * .105, .3, MAT.metal, 4); tube([0, y, h * 1.82], [0, y, h * 1.98], .7, .7, MAT.brass, 5); })); head(l * .3, h * .82, .85);
    },
    // Colossus: an ape. Fists, shoulders, and a head that could not find a neck.
    ape({ w, l, h, k, A, B, g, part }) {
      part('CT', () => { tube([-l * .05, 0, -h * .14], [0, 0, h * .22], w * .15, w * .16, MAT.dark, 9, 't'); limb([-l * .1, 0, h * .1], [0, 0, h * .84], w * .3, l * .62, A, 'p', 1.35, 1.15); limb([l * .22, 0, h * .3], [l * .44, 0, h * .7], w * .3, l * .22, B, 0, 1.15, .8); box(l * .42, 0, h * .36, 3, w * .2, h * .24, MAT.dark, 'g'); ball(-l * .36, 0, h * .72, w * .17, A); });
      part('HD', () => { limb([l * .16, 0, h * .82], [l * .56, 0, h * .8], w * .17, h * .3, A, 0, .85, .85); limb([l * .3, 0, h * .97], [l * .62, 0, h * .9], w * .19, h * .08, B); box(l * .57, 0, h * .78, 1.6, w * .13, h * .07, g); box(l * .55, 0, h * .64, 2, w * .12, h * .1, MAT.metal, 't'); });
      two((s, c) => part(c, () => { limb([-l * .04, s * w * .14, h * .76], [-l * .02, s * w * .42, h * .84], l * .62, h * .46, A, 'p', 1, .9); limb([-l * .3, s * w * .2, h * 1.02], [-l * .55, s * w * .26, h * 1.5], 4 * k, 4 * k, MAT.metal, 0, .8, .8); }));
    },
    // Leviathan: a ship's hull with a bridge, silos in the deck.
    ship({ w, l, h, k, A, B, g, part }) {
      part('CT', () => { limb([-l * .62, 0, h * .3], [l * .1, 0, h * .3], w * .24, h * .8, A, 'p', 1.1, 1); limb([l * .1, 0, h * .3], [l * .92, 0, h * .46], w * .4, h * .8, A, 'p', .05, .6); limb([-l * .62, 0, h * .74], [l * .1, 0, h * .74], w * .6, h * .1, B); limb([l * .1, 0, h * .74], [l * .98, 0, h * .8], w * .6, h * .1, B, 0, .05, 1); });
      part('HD', () => { box(-l * .3, 0, h * .78, l * .3, w * .24, h * .4, A, 'w', .9, .9); box(-l * .28, 0, h * 1.18, l * .34, w * .3, h * .12, B); box(-l * .1, 0, h * 1.0, 1.6, w * .2, h * .1, g); tube([-l * .34, 0, h * 1.3], [-l * .34, 0, h * 1.95], 1.1 * k, .4, MAT.metal, 5); limb([-l * .34, -w * .12, h * 1.62], [-l * .34, w * .12, h * 1.62], 1.2, 1.2, MAT.metal); });
      two((s, c) => part(c, () => { const y = s * w * .27; limb([-l * .6, y, h * .36], [l * .24, y, h * .36], w * .2, h * .7, A, 'p', 1, 1); for (const x of [-.42, -.2, .02]) tube([l * x, y + s * w * .03, h * .7], [l * x, y + s * w * .03, h * .84], w * .055, w * .055, MAT.metal, 8, 0, MAT.dark); }));
    },
    // God-Eater: a jaw with a body behind it.
    maw({ w, l, h, k, A, B, g, part }) {
      part('CT', () => { limb([-l * .75, 0, h * .62], [l * .02, 0, h * .58], w * .2, h * .56, A, 'p', 1.7, 1.55); for (let i = 0; i < 5; i++) tube([-l * (.68 - i * .15), 0, h * (.86 + i * .05)], [-l * (.95 - i * .15), 0, h * (1.35 + i * .1)], 2.4 * k, .2, MAT.bone, 5); limb([-l * .1, 0, h * .16], [l * .78, 0, h * .06], w * .32, h * .22, MAT.dark, 0, .75, .9); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) tube([l * (.12 + i * .125), s * w * (.145 - i * .008), h * .16], [l * (.14 + i * .125), s * w * (.135 - i * .008), h * .36], 1.5 * k, .1, MAT.bone, 4); });
      part('HD', () => { limb([-l * .02, 0, h * .7], [l * .9, 0, h * .56], w * .36, h * .5, A, 'p', .62, .55); limb([l * .1, 0, h * .97], [l * .8, 0, h * .76], w * .1, h * .12, B); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) tube([l * (.1 + i * .14), s * w * (.155 - i * .01), h * .46], [l * (.1 + i * .14), s * w * (.145 - i * .01), h * .25], 1.6 * k, .1, MAT.bone, 4); for (const s of [-1, 1]) for (const x of [.3, .48]) box(l * x, s * w * (.18 - x * .1), h * .72, 3.4 * k, 1.6, 1.8 * k, g); tube([l * .05, 0, h * .3], [l * .2, 0, h * .3], w * .1, w * .08, g, 8); });
      two((s, c) => part(c, () => { limb([-l * .34, s * w * .14, h * .74], [-l * .1, s * w * .42, h * .84], l * .5, h * .42, A, 'p', .9, .8); tube([-l * .5, s * w * .26, h * .9], [-l * .72, s * w * .32, h * 1.6], 2.6 * k, 2.2 * k, MAT.metal, 7, 0, MAT.dark); }));
    },
    // Anchorite: a tortoise with a mortar for a prayer.
    shell({ w, l, h, k, A, B, g, part }) {
      part('CT', () => { tube([-l * .08, 0, -h * .05], [-l * .08, 0, h * .2], w * .28, w * .34, MAT.dark, 10); dome(-l * .08, 0, h * .2, w * .35, h * .85, A, 10, 'p'); tube([-l * .08, 0, h * .16], [-l * .08, 0, h * .26], w * .37, w * .37, B, 10); });
      part('HD', () => { limb([l * .3, 0, h * .3], [l * .85, 0, h * .24], w * .13, h * .3, MAT.dark, 't'); limb([l * .66, 0, h * .34], [l * 1.04, 0, h * .24], w * .17, h * .4, A, 0, .7, .6); eyes(l * 1.02, w * .04, h * .24, 1.6 * k, g); });
      two((s, c) => part(c, () => { const y = s * w * .33; limb([-l * .3, y, h * .3], [l * .34, y, h * .4], w * .16, h * .5, A, 0, .8, .7); tube([-l * .4, y * .8, h * .8], [-l * .44, y * .8, h * 1.3], 1.6 * k, 1.3 * k, MAT.metal, 6, 0, MAT.dark); }));
    },
    // Basilica: a dome over a square, with a lantern on top.
    dome({ w, l, h, k, A, B, g, part }) {
      part('CT', () => { box(0, 0, -h * .1, l * 1.05, w * .5, h * .5, A, 'w', .95, .95); box(0, 0, h * .4, l * 1.05, w * .52, h * .08, B); tube([-l * .1, 0, h * .46], [-l * .1, 0, h * .66], w * .23, w * .23, MAT.stone, 12, 't'); dome(-l * .1, 0, h * .66, w * .24, h * .5, MAT.metal, 12); });
      part('HD', () => { tube([-l * .1, 0, h * 1.12], [-l * .1, 0, h * 1.36], w * .055, w * .055, g, 8); tube([-l * .1, 0, h * 1.36], [-l * .1, 0, h * 1.7], w * .07, .3, B, 8); box(l * .53, 0, h * .02, 2, w * .16, h * .3, MAT.dark, 't'); box(l * .55, 0, h * .3, 2, w * .3, h * .07, g); });
      two((s, c) => part(c, () => { const y = s * w * .33; box(0, y, -h * .08, l * .8, w * .16, h * .62, A, 'b', .9, .9); box(0, y, h * .54, l * .8, w * .17, h * .08, B); for (const x of [-.32, .32]) { tube([l * x, y, h * .6], [l * x, y, h * .78], 2.6 * k, 2.4 * k, MAT.stone, 6); tube([l * x, y, h * .78], [l * x, y, h * 1.06], 2.8 * k, .2, B, 6); } }));
    },
    // Stray: half a frame, a cage and a borrowed engine.
    cage({ w, l, h, k, A, B, g, part }) {
      part('CT', () => { box(-l * .2, 0, -1, l * .6, w * .32, h * .44, A, 'p', .9, .9); for (const s of [-1, 1]) rail([[-l * .2, s * w * .15, h * .4], [-l * .1, s * w * .15, h * 1.2], [l * .42, s * w * .13, h * 1.05], [l * .62, s * w * .13, h * .3], [l * .1, s * w * .15, h * .05]], 1.6, 1.6, B); limb([l * .42, -w * .13, h * 1.05], [l * .42, w * .13, h * 1.05], 1.5, 1.5, B); });
      part('HD', () => { box(l * .12, 0, h * .36, l * .34, w * .2, h * .42, MAT.dark); box(l * .2, 0, h * .78, 3.4, 3, 2.8, MAT.bone); box(l * .34, 0, h * .84, .8, 2, 1, g); });
      two((s, c) => part(c, () => { const y = s * w * .33; if (s < 0) { tube([-l * .7, y, h * .6], [l * .2, y, h * .6], h * .34, h * .36, MAT.rust, 8, 't', MAT.dark); tube([-l * .5, y, h * .9], [-l * .7, y, h * 1.6], 1.6, 1.5, MAT.metal, 6, 0, MAT.dark); limb([0, -w * .12, h * .4], [0, y, h * .5], 3, 3, MAT.dark); } else { limb([0, w * .12, h * .5], [0, y, h * .66], 2.6, 3, MAT.metal); limb([-l * .3, y, h * .66], [l * .35, y, h * .56], w * .2, h * .3, A, 'p', .8, .8); } }));
    },
    // Crawler: a lorry. Cab in front, load behind.
    lorry({ w, l, h, k, A, B, g, part }) {
      part('CT', () => { box(0, 0, -1, l * 1.5, w * .4, h * .3, MAT.dark, 't'); box(-l * .28, 0, h * .24, l * .95, w * .62, h * .72, A, 'r', .98, .94); for (const x of [-.6, -.28, .04]) limb([l * x, -w * .32, h * .98], [l * x, w * .32, h * .98], 2.2, 2, B); });
      part('HD', () => { box(l * .5, 0, h * .2, l * .42, w * .52, h * .72, B, 'p', .8, .92); box(l * .7, 0, h * .56, 2.4, w * .4, h * .26, g); box(l * .73, 0, h * .24, 2, w * .44, h * .16, MAT.metal, 't'); for (const s of [-1, 1]) box(l * .75, s * w * .2, h * .3, 1.4, 3, 2.4, g); });
      two((s, c) => part(c, () => { box(-l * .3, s * w * .34, h * .1, l * .7, w * .07, h * .34, MAT.rust, 'h'); }));
    },
  };
})();
// Arms and legs by the same name. arm: plate (square pauldron), round, long (reaches down), pod (a gun on a strut), fist, none. leg: plate, slim, bell, tube; foot: sole, claw, hoof.
const LIMBS = {
  hound: ['pod', 'slim', 'claw'], bubble: ['pod', 'slim', 'claw'], monk: ['bare', 'slim', 'sole'], skate: ['pod', 'slim', 'hoof'], knight: ['round', 'bell', 'sole'], hunch: ['long', 'tube', 'claw'], yoke: ['pod', 'tube', 'claw'], boiler: ['bare', 'tube', 'hoof'],
  gate: ['tower', 'bell', 'hoof'], coffin: ['pod', 'plate', 'claw'], ribs: ['bare', 'slim', 'sole'], turret: ['pod', 'plate', 'hoof'], nave: ['tower', 'bell', 'hoof'], ape: ['fist', 'tube', 'sole'], ship: ['pod', 'plate', 'hoof'], maw: ['long', 'plate', 'claw'], shell: ['pod', 'bell', 'hoof'], dome: ['tower', 'plate', 'hoof'], cage: ['pod', 'tube', 'claw'], lorry: ['none', 'tube', 'hoof'],
};
// One arm in its own space: the shoulder at [0, 0, z], guns at mounts' places.
function hullArm(kind, sd, { w, l, h, k, z }, pal, guns) {
  const A = pal.a, B = pal.b, { box, limb, tube } = G, aw = w * .15, y = sd * aw * .4, gz = h * .18;
  if (kind === 'none') return guns(); if (kind === 'pod') { limb([-l * .05, -sd * w * .1, z], [0, y, gz + 2], aw * .7, aw * .7, MAT.dark); tube([-l * .4, y, gz], [l * .34, y, gz], aw * .62, aw * .72, A, 8, 0, MAT.dark); tube([-l * .18, y, gz], [-l * .06, y, gz], aw * .82, aw * .82, B, 8); }
  else if (kind === 'bare') { ball(0, sd * aw * .2, z, aw * .75, B); limb([0, sd * aw * .3, z], [-l * .12, sd * aw * .7, h * .28], aw * .7, aw * .7, MAT.dark, 't'); limb([-l * .14, sd * aw * .7, h * .24], [l * .36, y, gz], aw * .9, aw * 1.1, A, 0, .85, .8); }
  else if (kind === 'round') { const r = w * .15; limb([0, sd * aw * .3, z], [-l * .08, sd * aw * .5, h * .2], aw, aw * 1.1, MAT.dark, 't'); tube([-l * .12, y, gz], [l * .4, y, gz], aw * .7, aw * .6, A, 8, 0, B); tube([0, sd * r * .15, z - h * .2], [0, sd * r * .25, z + h * .06], r * 1.12, r * 1.05, A, 9); tube([0, sd * r * .25, z + h * .06], [0, sd * r * .2, z + h * .34], r * 1.05, r * .4, A, 9); tube([0, sd * r * .15, z - h * .26], [0, sd * r * .15, z - h * .16], r * 1.24, r * 1.24, B, 9); }
  else if (kind === 'long') { limb([0, sd * aw * .2, z + 1], [-l * .2, sd * aw * .9, h * .1], aw * 1.05, aw * 1.05, A, 'p', .8, .8); tube([-l * .2, sd * (aw * .9 - 2), h * .1], [-l * .2, sd * (aw * .9 + 2), h * .1], aw * .7, aw * .7, B, 7); limb([-l * .2, sd * aw * .9, h * .1], [l * .34, y, gz - 1], aw * .8, aw * .9, MAT.metal, 't', 1.1, 1.1); limb([l * .1, y, h * .1], [l * .3, y, -h * .35], aw * .6, aw * .6, MAT.dark, 0, .6, .6); for (const q of [-1, 1]) limb([l * .3, y + q * 2, -h * .35], [l * .48, y + q * 3.4, -h * .52], 2 * k, 2 * k, MAT.bone, 0, .3, .3); }
  else if (kind === 'fist') { ball(0, sd * aw * .5, z + h * .02, aw * 1.35, A); limb([0, sd * aw * .7, z - h * .1], [-l * .02, sd * aw * .9, h * .14], aw * 1.1, aw * 1.1, MAT.dark, 't'); limb([-l * .06, sd * aw * .9, h * .22], [l * .12, sd * aw * .8, -h * .42], aw * 1.9, aw * 2, A, 'p', 1.12, 1.12); limb([l * .11, sd * aw * .8, -h * .38], [l * .13, sd * aw * .8, -h * .5], aw * 2.2, aw * 2.3, B); limb([l * .13, sd * aw * .8, -h * .5], [l * .16, sd * aw * .7, -h * .68], aw * 1.7, aw * 1.8, MAT.metal, 't', .8, .8); }
  else if (kind === 'tower') { const s = w * .2; box(0, sd * s * .25, h * .06, l * .56, s, z + h * .1, A, 'b', .92, .86); box(0, sd * s * .25, z + h * .14, l * .6, s * 1.06, h * .07, B); for (const x of [-.2, 0, .2]) box(l * x, sd * s * .55, z + h * .21, 2.2 * k, 2.2 * k, 2.4 * k, MAT.stone); box(l * .12, y, h * .02, l * .5, aw * 1.3, h * .3, MAT.dark, 0, .9, .85); }
  guns();
}
// A leg from hip to knee to foot, and what it stands on.
function hullLeg(kind, foot, hp, kn, ft, lift, lw, fb, k, A, B) {
  const { box, limb, tube } = G, an = [ft[0], ft[1], lift + 2.5 * k];
  if (kind === 'slim') { limb(hp, kn, lw * .62, lw * .7, A, 0, .7, .7); limb(an, kn, lw * .42, lw * .5, MAT.dark, 't'); limb([lerp(an[0], kn[0], .35), an[1], lerp(an[2], kn[2], .35)], kn, lw * .72, lw * .5, A, 0, .7, .9); ball(kn[0], kn[1], kn[2], lw * .42, B); }
  else if (kind === 'bell') { limb(hp, kn, lw * .8, lw * .85, MAT.dark, 't'); limb(kn, [ft[0], ft[1], lift + 1.5], lw * .8, lw * .8, A, 'p', 1.5, 1.5); limb([lerp(kn[0], ft[0], .8), lerp(kn[1], ft[1], .8), lerp(kn[2], lift, .8)], [ft[0], ft[1], lift + 1], lw * 1.25, lw * 1.3, B, 0, 1.1, 1.1); limb([kn[0] + lw * .3, kn[1], kn[2] - lw * .4], [kn[0] + lw * .45, kn[1], kn[2] + lw * .5], lw * .7, lw * .4, B, 0, .5, .6); }
  else if (kind === 'tube') { tube(hp, kn, lw * .36, lw * .34, MAT.dark, 7); tube(kn, an, lw * .5, lw * .36, A, 8); tube([kn[0], kn[1] - lw * .55, kn[2]], [kn[0], kn[1] + lw * .55, kn[2]], lw * .48, lw * .48, B, 8); tube([kn[0] - lw * .55, kn[1], kn[2]], [an[0] - lw * .5, an[1], an[2] + 2], k, k, MAT.metal, 5); }
  else { limb(hp, kn, lw * .9, lw * 1.05, A, 'p', .8, .8); limb(an, kn, lw * .8, lw * 1.05, A, 'p', 1.1, .9); tube([kn[0], kn[1] - lw * .7, kn[2]], [kn[0], kn[1] + lw * .7, kn[2]], lw * .5, lw * .5, B, 6); }
  if (foot === 'claw') { for (const a of fb ? [-.7, 0, .7] : [-.5, .5]) limb([ft[0], ft[1], lift + 2 * k], [ft[0] + Math.cos(a) * lw * 1.5, ft[1] + Math.sin(a) * lw * 1.3, lift + .8], lw * .5, 3 * k, MAT.metal, 0, .5, .4); limb([ft[0], ft[1], lift + 2 * k], [ft[0] - lw * .9, ft[1], lift + .8], lw * .45, 3 * k, MAT.metal, 0, .5, .4); }
  else if (foot === 'hoof') tube([ft[0], ft[1], lift], [ft[0], ft[1], lift + 3 * k], lw * .95, lw * .62, MAT.metal, 8);
  else { box(ft[0] + lw * .3, ft[1], lift, lw * 2, lw * 1.1, 2.8 * k, MAT.metal, 0, .7, .8); box(ft[0] + lw * 1.1, ft[1], lift, lw * .7, lw * .95, 1.8 * k, MAT.dark, 0, .5, 1); }
}
// Where a hat sits and a medal hangs: hat x (of l), top of the head z (of h; 0: on a common head standing at the third number), front of the chest (of l).
const HULL_WEAR = {
  hound: [.36, .98, 0, .84], bubble: [.28, 1.3, 0, .5], monk: [0, 1.3, 0, .42], skate: [.5, .66, 0, .74], knight: [.08, 0, .9, .57], hunch: [.44, .92, 0, .54], yoke: [.52, .46, 0, .56], boiler: [.02, 0, 1.02, .5], gate: [.1, 0, 1.02, .44], coffin: [.7, .66, 0, .84],
  ribs: [.12, 0, .92, .5], turret: [-.12, 1.2, 0, .74], nave: [.3, 0, .82, .54], ape: [.38, 1.04, 0, .5], ship: [-.28, 1.32, 0, .7], maw: [.4, .92, 0, .86], shell: [.8, .5, 0, .46], dome: [-.1, 1.4, 0, .57], cage: [.2, 1.18, 0, .56], lorry: [.5, .92, 0, .76],
};
