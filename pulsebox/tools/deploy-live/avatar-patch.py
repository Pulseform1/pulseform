#!/usr/bin/env python3
"""Small changes to the avatar studio's source (unpacked from the AVV commit) before it is built for the live site.
Usage: python3 avatar-patch.py /tmp/pbx-av-src/pulsebox
- The owner's account (PhilioTHeGOAT) also owns the Tuxedo.
- The "Make your avatar" banner shows to everyone, not only signed-in players with no avatar yet. Players who already have
  one see "Edit my avatar" instead. "Not now" still hides it for the visit.
Every change checks that its anchor is there once, so a newer avatar commit that moved things stops the build instead of
quietly losing a change."""
import sys, os

root = sys.argv[1]


def ed(rel, a, b):
    p = os.path.join(root, rel)
    s = open(p, encoding='utf8').read()
    assert s.count(a) == 1, rel + ': anchor not found once: ' + a[:70]
    open(p, 'w', encoding='utf8').write(s.replace(a, b))


ed('avatar-studio/src/80-state.js', ".concat(isOwnerUser() ? OWNER_IDS() : [],", ".concat(isOwnerUser() ? OWNER_IDS().concat(['top:suit-tux']) : [],")
ed('avatar-studio/site/hub-avatar.py', "c.hidden = !(ready && user() && !has() && !later());",
   "c.hidden = !(ready && !later()); if (c) { const h = has(), t = $('avCardTitle'), g = c.querySelector('.av-go'), m = c.querySelector('.av-meta'), q = c.querySelector('.av-txt p'); "
   "if (t) t.innerHTML = h ? 'Your <em>avatar</em>' : 'Make your <em>avatar</em>'; if (g) { g.dataset.av = h ? 'edit' : 'start'; g.innerHTML = (h ? 'Edit my avatar' : 'Create my avatar') + ' <b aria-hidden=\"true\">&rarr;</b>'; } "
   "if (m) m.textContent = h ? 'Change it any time' : 'Free \\u00b7 takes about a minute'; if (q) q.textContent = h ? 'Change your face, hair, outfit and style any time. It is your picture everywhere on Pulsebox.' : 'Pick your face, hair, outfit and style, step by step. It becomes your picture everywhere on Pulsebox.'; }")
print('avatar-patch: owner tuxedo, banner for everyone')
