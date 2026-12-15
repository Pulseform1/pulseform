// Lightweight text commentary that reacts to what actually happened in the game.
const pick = (rng, a) => a[Math.floor(rng() * a.length)];
export function commentaryFor(m, e, name) {
  const r = m.rng, team = i => m.teams[i]?.info;
  switch (e.type) {
    case 'score': {
      if (e.pts === 1) return null;
      const who = name(e.id) || team(e.team).name;
      if (e.buzzer) return { text: `${who} at the buzzer... GOOD! ${pick(r, ['Unbelievable!', 'What a finish!', 'Pandemonium!'])}`, tone: 'hype' };
      if (e.goaltend) return null;
      if (e.shotType === 'dunk') return { text: pick(r, [`${who} throws it down!`, `Slam! ${who} with authority!`, `${who} rises and hammers it home!`]) + (e.assist ? ` Great feed from ${name(e.assist)}.` : ''), tone: 'hype' };
      if (e.three) return { text: pick(r, [`${who} from downtown... BANG!`, `${who} buries the three!`, `Splash! ${who} from deep.`, `${who} lets it fly... got it!`]) + (e.assist ? ` ${name(e.assist)} with the assist.` : ''), tone: 'hype' };
      if (e.andOne) return { text: `${who} scores through the contact. And one!`, tone: 'hype' };
      if (e.shotType === 'layup') return { text: pick(r, [`${who} lays it in.`, `${who} finishes at the rim.`, `Easy two for ${who}.`]) + (e.assist ? ` Nice dish by ${name(e.assist)}.` : '') };
      if (e.shotType === 'tip') return { text: `Tipped in! Second-chance points for ${team(e.team).name}.` };
      return { text: pick(r, [`${who} knocks it down.`, `${who} hits the jumper.`, `Pull-up... good from ${who}.`, `${who} with the bucket.`]) + (e.assist ? ` Assist ${name(e.assist)}.` : '') };
    }
    case 'block': return { text: pick(r, [`REJECTED by ${name(e.id)}!`, `${name(e.id)} says no!`, `Get that out of here! ${name(e.id)} with the block.`]), tone: 'hype' };
    case 'steal': return { text: e.intercept ? `${name(e.id)} jumps the passing lane!` : pick(r, [`${name(e.id)} picks the pocket!`, `Stolen by ${name(e.id)}!`]), tone: 'hype' };
    case 'alleyOop': return { text: `Lob... ALLEY-OOP for ${name(e.id)}!`, tone: 'hype' };
    case 'doubleTeam': return { text: `They're sending two at ${name(e.id)} now.` };
    case 'tip': return { text: `${name(e.id)} wins the tip for ${team(e.team).name}.` };
    case 'periodEnd': return { text: e.ot ? `We're tied! Heading to overtime.` : `That's the end of the ${ordinal(e.period)} ${m.rules.periods === 2 ? 'half' : 'quarter'}.` };
    case 'final': return { text: `Final: ${team(e.winner).city} ${team(e.winner).name} win it, ${Math.max(m.teams[0].score, m.teams[1].score)}-${Math.min(m.teams[0].score, m.teams[1].score)}.`, tone: 'hype' };
    case 'switch': return r() < 0.3 ? { text: 'They switch on the screen.' } : null;
  }
  return null;
}
export const ordinal = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
