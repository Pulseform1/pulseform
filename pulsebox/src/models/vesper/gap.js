/* how much further apart the two sides stand in the battle, in metres (build-battle.sh sets it; the viewers leave it at nothing).
   reach() stretches a dash or a lunge by the same amount, so that whatever used to land still lands */
export const GAP = typeof GAPZ === 'undefined' ? 0 : GAPZ, reach = z => z + GAP * Math.min(1, Math.max(0, (z - .25) / 1.6));
