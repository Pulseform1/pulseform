#!/bin/bash
# Rebuilds exactly what box.pulseform.org serves (embedded-worker mode) in a separate git worktree, so the live
# site never picks up unreleased work on the branch (the education games stay off). Usage:
#   bash pulsebox/tools/deploy-live/build.sh            -> builds $WT/pulsebox/worker.js
#   cd $WT/pulsebox && CLOUDFLARE_API_TOKEN=proxy-injected npx --yes wrangler deploy -c wrangler.embedded.toml --message "..."
# To ship a new game or update: add its files from a pushed commit in the "games on top" section below, add its hub
# entry text file next to this script, pin its media to that commit in PIN, then diff against the live site first.
set -e
DIR=$(cd "$(dirname "$0")" && pwd); REPO=$(cd "$DIR/../../.." && pwd); WT=${WT:-/tmp/pulsebox-deploy-wt}
PPG2=e44bbc713c8ca2c1573ae7f68eb31ced91a00156   # Paper Plane Glide 2 page and media
REV=fc50f2886a71bcdc8fd7ed762a53d697555f4806    # Cluck Launch 1 and 2, Paper Plane Glide visual revamp
DP=dfd214ff2c9b4749daa513aa3d57f293eaa0681d     # Dragon Packs
LM=27097078    # Legend Maker: coins banked as they are earned; before 38672b7d: training camp to 99; before: delete legends, new reel, past 99, Prestige, Hall of Fame pages, Teams (seasons, Scout Tokens, team mini-games)
PB=8061c4a    # Pocket Bowl: snow footprints, leagues, aging, XP, trophies, gear, daily play, rival
CC=5aa0876    # Combo Cubes: faster drawing, tall-screen layout, spins, combo pips, smarter trays, danger glow, glossier look
DPF=b743fb95aef26230ed764b8d5a4f7bf6b8cd07c4   # Duelpoint: Prismatic rarity, Cold Fracture and the code-only Swampus Swatter (before: 29e35da1 kneeling hitboxes); hitboxes kneel when planting or defusing (before: 1b266296 agent balance pass); agent balance pass (before: bd954430 Bloom smoke again, smoke sight rule, Nova toned down); Bloom smoke again, no seeing out of smokes (Vex in his own), Nova toned down (before: fbb5911c gifts, codes and events); gifts, codes and events (admin panel), faster recovery from drops, Veil aimed again (before: 38672b7d buy timer skips to 3 s when everyone is ready; before: ability pass (E ability on Z, pick up on E, keys in every prompt, Esc stays full screen, Vex blink onto boxes and multi-smoke map, Gloom band, flare without gravity, 360 Watcher, faster Shockwave, Talon bows, curving Firewall, Lockdown 30 m, sentry hologram, Sunder band, medallion timer, Bloom hologram, solid single gem wall); before: second agent update (Bastion, Wraith, Talon, Ember, Axiom, Vanta, Tessel, Meridian), pickup on H, shaders warmed at load; before: Vex, Iris, Nova and Bastion reworks, pause menu on Escape, phone inspect button, party tabs, aimed areas on the minimap, busier Verdance and Sandgate (before: more to see past the walls on every map; the menu back to the earlier layout (no Career, no Pass), livelier; hands hold the fruit in strict teacher mode; Riftborn straight barrels and an even rift; locker and store pictures follow strict teacher mode; strict teacher mode (fruit guns, a menu button, a code to turn it on for everyone, a one-time notice), glossy paint on the Mythic and Paragon skins, shrouds wrapped; nothing pokes past or through a sidearm's muzzle; the skins' surfaces in the fast look too; Glyphbound in grey stone with gold veins; real surfaces on the skins' black and grey materials; the Mythic and Paragon skin lines rebuilt with bodies of their own, knives and round-ending finishers (before: online gun pickups on every screen, Prime Meridian, AUTO quality)))
FH=943c0bb    # Flop Hoops: CPU levels, dunks, 2-point shots, ON FIRE, comeback boost, callouts, tips
DDV=28b4443   # Dicedelve: d20s, relics, bosses, VFX, animations, new knight (page, media and hub entry)
DDI=7fd210812c6e033b20d5aacbac19efc6db48f5af   # Delivery Disaster, no blood or gore (before: 6ea27b02; chaos update: guide, detours, barrels, new events, coworker crashes, crash damage; with gore, gigs, garage, smoother Low): page, media, hub entry and its room server (delivery-rooms.js, DELIVERY binding, migration v11)
CBV=78601c74   # Critter Breeder: tower twists, perks and chests, twin eggs, recipes and generations, animated critters, new main menu (before: tower luck bonus and stronger brews) (page, media and hub entry)
KOV=262719de3bb8bee05798254b72678103c98a853d   # Keep Out!: merging traps, powered-up trap looks (before: c9dc85fb trap upgrades, smooth mode); trap upgrades, smooth mode for slow computers (before: 0da40f04 new menus, take-downs, team wall bashing); new menus, defeat screen, satisfying take-downs, team wall bashing (before: 77961d3f no kill boxes, wall limit, champions); no kill boxes, wall limit, tougher champions, trap bar fix (before: ead91a54 trap limits, wear, insane horde); trap limits, wear, insane learning horde (before: 40821b39 gold shop, talking wizard, 4 new traps); gold shop, talking wizard, 4 new traps, juice (before: 6013289e learning horde, building locked in waves, road slider, victory screen, new cover; learning horde, building locked in waves, road slider, victory screen, new cover (before: 7fd21081 longer roads; 8510b1f5 pixel rebuild, d75e281b first version) (page, media and hub entry)
LHV=aafb5d93107cc353547c28bba84cf3ddddb8a804   # Lighthouse Keeper Rush: first-person co-op for 1 to 3 keepers (page, media and hub entry)
BFV=fd3bc697   # Blastfield: helicopters no longer wreck themselves on takeoff (before: d35cc760 helicopters no longer clip into walls) (before: c36f4120 crash-through, no hitches, tank camera, pieces rest at their angle, rubble) (before: 3e4f34bd phone controls, square cover; 9e4d1784 first release) phone controls, steady footing, square cover with the title at the top (before: 9e4d1784 first release, three maps, voxel models, spawn menu) (page, media and hub entry)
BHV=ff3f3d53   # Burnhollow: Nightmare log (4x tougher wood) (before: de02280a first release) (page, media and hub entry)
PCV=59afc610   # Pulse Chests: beach, minigames, goals, levels, 2 Pulse Tokens, 5 Update and 5 Wish Tickets (before: c1ceda2b; page, media, server and hub entry)
SDV=757d088b9f131fd92ad65d14f0e9853ad17576c0   # Sunset Dash: pixel runner, 18 levels, saved progress, endless per world, shop (page, media and hub entry)
SKV=b52aaca7b78c4989230da973280e8e43015dab42   # Skybreak: computer controls on touchscreen laptops and Chromebooks (before: 5a0204fb); 3D fighter jets, bot dogfights, Canyon Run; new players start at level 0 with 0 coins (page, media and hub entry)
CGV=dd6dfc5326a0249c4255934a76504b2c645c2dbd   # Chaos Gambit: bots play at their labelled rating, pin chains only for pins to the king
FEV=18093fbdf951c5cf0b31341a3ed0a2a967c72e3b   # Fake Exhibit: tells, stay still, lobby (before: aac14355); friends share the guard job (before: 6e2c65c0); first release, build a disguise and hide in a museum, bots or online up to 8 (page, media and hub entry)
WFV=2a3212c0555e4540039e8f9fe5adf60a24dad132   # Write or Flight: big words balanced (before: 1114f321); 2,000 more words, harder balance (before: 4ecd3696); internet nonsense words, 67, little brother (before: 156db95c first release), write any word and it comes to life (page, media and hub entry)
LWV=03f1be2690c17628987c19b5408ce9d4275555e9   # Let There Be Watts: first release, a long idle game (page, media and hub entry)
NGV=b279082ffaaaf45d9cf9fd784c6ccf4663c23782   # Nobody's Garden: first release, a long idle game (page, media and hub entry)
LLV=d2edf9de4d39d68e7a82a500e4a26b7bb98bd790   # Lost Luggage: first release, a detective game in ten nights at an airport lost and found (page, media and hub entry)
HWV=a9af7ed3228b2eb9557f324b9c796e40e806b0c8   # Hearthwake: first release, a turn-based 4X with paper interface and storybook leaders (page, media and hub entry)
FBV=618e65ed   # Fusion or Bust: short eras, builds, timed crises, rival, gadgets, mini-games, unlocks, daily challenge (page, media and hub entry)
ORV=71d3ddd431392e84c0d0e56d9211a667e60905c8   # Orbitrary: try again on a miss, about 30,000 accepted answers, smarter matching
AVV=59c907cff6b534393a9548f2460701a724663dc1   # Avatar studio: (before: 5058d536) avatars no bigger than level badges, one-line phone header; the creator page (built from this commit), the avatar banner and its picture, avatars on the account button and profile
LBW=94983adeff44f0c166de40d67dbecef7c193cb60   # Leaderboard: every way to raise your Pulse Score explained, five new ones (days, busy weeks, favourite games, ratings, avatar), tap-to-show game lists
RCP=0b868ec166ca9136253660a8d22469f347d62a45   # Daily safety caps for the room servers that stay awake (Delivery Disaster, Arrowwood, The Hollow, arcade games)
CWH=52b59af   # Cloudwash: revamped look and spray, grime painted kind by kind, richer scenes, a STYLE shop of looks
cd "$REPO"
git worktree remove --force "$WT" 2>/dev/null || true; rm -rf "$WT"; git worktree prune; git worktree add -q --detach "$WT" aaed9ca
cd "$WT/pulsebox"
# ---- the live base (as deployed through Nov 23): aaed9ca + server hardening, top-100, saves, Duelpoint 5v5, Cluck Launch 2, SEO
H=75bb923; D=$(git -C "$REPO" log -1 --format=%h $H -- pulsebox/public/games/duelpoint.html)
sed -i "s/BIG_ROOMS = { 'odd-crowd': 14 }/BIG_ROOMS = { 'odd-crowd': 14, duelpoint: 12 }/" api.js
cd .. && git apply "$DIR/harden.patch" && git apply "$DIR/top100.patch" && cd pulsebox
git checkout $D -- public/games/duelpoint.html public/media/duelpoint-cover.jpg
git checkout 8521022 -- public/games/frontier-hunter-lab-c2811d1c.html
git checkout $H -- public/games/cluck-launch.html public/games/cluck-launch-2.html public/games/neon-swarm.html public/media/cluck-launch-2-cover.jpg public/media/cluck-launch-2-shot1.jpg public/media/cluck-launch-2-shot2.jpg public/media/cluck-launch-2-trailer.mp4
git show $H:pulsebox/public/index.html > /tmp/branch-index.html
DIR="$DIR" python3 - <<'EOF'
import os
p='public/index.html'; s=open(p).read(); L=s.split('\n'); N=open(os.environ['DIR']+'/new-index.html').read().split('\n')
assert L[1390].strip().startswith('pitch: "Eight operatives') and N[1390].strip().startswith('pitch: "Ten agents')
L[1390]=N[1390]; L[1391]=N[1391]; s='\n'.join(L)
for a,b in [('1v1 to 3v3','1v1 to 5v5'),('2v2 teams','Up to 5v5')]: s=s.replace(a,b)
b=open('/tmp/branch-index.html').read(); k1='  {\n    id: "cluck-launch-2",'; k2='  {\n    id: "cluck-launch",'
blk=b[b.index(k1):b.index(k2)]; assert 'cluck-launch-2-cover' in blk and s.count(k2)==1 and k1 not in s
s=s.replace(k2, blk+k2); s=s.rstrip('\n')+'\n'+open(os.environ['DIR']+'/kblock.html').read(); open(p,'w').write(s)
p='build-worker.py'; s=open(p).read()
a="for f in sorted(glob.glob(os.path.join(PUB, 'games', '*.html'))):\n"
s=s.replace(a,"shallow = subprocess.run(['git', 'rev-parse', '--is-shallow-repository'], cwd=HERE, capture_output=True, text=True).stdout.strip() == 'true'\n"+a,1)
a="    if '-lab-' in gid: continue  # private test pages stay out of the hub's data\n"
s=s.replace(a,a+"    if shallow and gid in added: continue\n",1); open(p,'w').write(s)
EOF
python3 "$DIR/seo-head.py" public/index.html
cd .. && git apply "$DIR/save.patch" && cd pulsebox && git checkout -- public/games-added.json
# ---- games on top (each from a pushed commit)
git checkout $PPG2 -- public/games/paper-plane-glide-2.html public/media/ppg2-cover.jpg public/media/ppg2-shot1.jpg public/media/ppg2-shot2.jpg public/media/ppg2-trailer.mp4
git checkout $REV -- public/games/cluck-launch.html public/games/cluck-launch-2.html public/games/paper-plane-glide.html public/media/cluck-launch-2-cover.jpg public/media/cluck-launch-2-shot1.jpg public/media/cluck-launch-2-shot2.jpg public/media/cluck-launch-2-trailer.mp4
git checkout $DP -- public/games/mythic-armies.html public/media/mythic-armies-cover.jpg public/media/mythic-armies-shot1.jpg public/media/mythic-armies-shot2.jpg public/media/mythic-armies-trailer.mp4
git checkout $LM -- public/games/legend-maker.html
git checkout $PB -- public/games/pocket-bowl.html
git checkout $CC -- public/games/combo-cubes.html
git checkout $DPF -- public/games/duelpoint.html
git checkout $DPF -- public/dp-admin.html   # Duelpoint's admin page (noindex; needs the admin key)
sed -i "s/\['index.html', 'bugs.html', 'picks.html'\]/['index.html', 'bugs.html', 'picks.html', 'dp-admin.html']/" build-worker.py && grep -q "'dp-admin.html'" build-worker.py
git checkout $FH -- public/games/flop-hoops.html
git checkout $CWH -- public/games/cloudwash.html
git checkout $DDI -- public/games/delivery-disaster.html public/media/delivery-disaster-cover.jpg public/media/delivery-disaster-shot1.jpg public/media/delivery-disaster-shot2.jpg public/media/delivery-disaster-trailer.mp4 delivery-rooms.js
DELIVERY=1 python3 - <<'PYEOF'
# Delivery Disaster's rooms: import, export and route DeliveryRoom in the worker, and bind it with its own migration
p='build-worker.py'; s=open(p).read()
a="import { ArrowwoodRoom, ArrowwoodBank } from './arrowwood-rooms.js';\n"; assert s.count(a)==2
s=s.replace(a, a+"import { DeliveryRoom, deliveryApi } from './delivery-rooms.js';\n").replace('ArrowwoodRoom, ArrowwoodBank };', 'ArrowwoodRoom, ArrowwoodBank, DeliveryRoom };')
a='      return api(request, env, ctx, GAME_IDS, ELITE);\n    }\n    if (request.method'; assert s.count(a)==1
s=s.replace(a, "      if (new URL(request.url).pathname === '/api/delivery/ws' && env.DELIVERY) return deliveryApi(request, env, new URL(request.url));\n"+a)
open(p,'w').write(s)
p='wrangler.toml'; s=open(p).read(); assert 'DeliveryRoom' not in s and 'tag = "v9"' in s and 'tag = "v10"' not in s
s=s.rstrip('\n')+'\n\n# DELIVERY DISASTER (delivery-rooms.js): one Durable Object per room code relays and scores up to 4 couriers\n[[durable_objects.bindings]]\nname = "DELIVERY"\nclass_name = "DeliveryRoom"\n\n[[migrations]]\ntag = "v11"\nnew_sqlite_classes = ["DeliveryRoom"]\n'
open(p,'w').write(s)
PYEOF
git checkout $CBV -- public/games/critter-breeder.html public/media/critter-breeder-cover.jpg public/media/critter-breeder-shot1.jpg public/media/critter-breeder-shot2.jpg public/media/critter-breeder-trailer.mp4
git checkout $LHV -- public/games/lighthouse-keeper-rush.html public/media/lighthouse-keeper-rush-cover.jpg public/media/lighthouse-keeper-rush-shot1.jpg public/media/lighthouse-keeper-rush-shot2.jpg public/media/lighthouse-keeper-rush-trailer.mp4
git checkout $KOV -- public/games/keep-out.html public/media/keep-out-cover.jpg public/media/keep-out-shot1.jpg public/media/keep-out-shot2.jpg public/media/keep-out-trailer.mp4
git checkout $DDV -- public/games/dicedelve.html public/media/dicedelve-cover.jpg public/media/dicedelve-shot1.jpg public/media/dicedelve-shot2.jpg public/media/dicedelve-trailer.mp4
git checkout $BFV -- public/games/blastfield.html public/media/blastfield-cover.jpg public/media/blastfield-shot1.jpg public/media/blastfield-shot2.jpg public/media/blastfield-trailer.mp4
git checkout $BHV -- public/games/burnhollow.html public/media/burnhollow-cover.jpg public/media/burnhollow-shot1.jpg public/media/burnhollow-shot2.jpg public/media/burnhollow-trailer.mp4
git checkout $PCV -- public/games/pulse-chests.html public/media/pulse-chests-cover.jpg public/media/pulse-chests-shot1.jpg public/media/pulse-chests-shot2.jpg public/media/pulse-chests-trailer.mp4 pulse-token.js
git checkout $ORV -- public/games/orbitrary.html public/media/orbitrary-cover.jpg public/media/orbitrary-shot1.jpg public/media/orbitrary-shot2.jpg public/media/orbitrary-trailer.mp4 orbit-answers.js
git checkout $FBV -- public/games/fusion-or-bust.html public/media/fusion-or-bust-cover.jpg public/media/fusion-or-bust-shot1.jpg public/media/fusion-or-bust-shot2.jpg public/media/fusion-or-bust-trailer.mp4
git checkout $SDV -- public/games/sunset-dash.html public/media/sunset-dash-cover.jpg public/media/sunset-dash-shot1.jpg public/media/sunset-dash-shot2.jpg
git checkout $SKV -- public/games/skybreak.html public/media/skybreak-cover.jpg public/media/skybreak-shot1.jpg public/media/skybreak-shot2.jpg
git checkout $FEV -- public/games/fake-exhibit.html public/media/fake-exhibit-cover.jpg public/media/fake-exhibit-shot1.jpg public/media/fake-exhibit-shot2.jpg public/media/fake-exhibit-trailer.mp4
git checkout $WFV -- public/games/write-or-flight.html public/media/write-or-flight-cover.jpg public/media/write-or-flight-shot1.jpg public/media/write-or-flight-shot2.jpg public/media/write-or-flight-trailer.mp4
git checkout $LWV -- public/games/let-there-be-watts.html public/media/let-there-be-watts-cover.jpg public/media/let-there-be-watts-shot1.jpg public/media/let-there-be-watts-shot2.jpg public/media/let-there-be-watts-trailer.mp4
git checkout $NGV -- public/games/nobodys-garden.html public/media/nobodys-garden-cover.jpg public/media/nobodys-garden-shot1.jpg public/media/nobodys-garden-shot2.jpg public/media/nobodys-garden-trailer.mp4
# LOST LUGGAGE OFF (taken off the site Dec 24; uncomment the lines marked LOST LUGGAGE OFF and re-add its date, pins and replaces to bring it back): git checkout $LLV -- public/games/lost-luggage.html public/media/lost-luggage-cover.jpg public/media/lost-luggage-shot1.jpg public/media/lost-luggage-shot2.jpg public/media/lost-luggage-trailer.mp4
# (Hearthwake is off the site for now, Dec 24: uncomment the lines marked HEARTHWAKE OFF to bring it back) HEARTHWAKE OFF: git checkout $HWV -- public/games/hearthwake.html public/media/hearthwake-cover.jpg public/media/hearthwake-shot1.jpg public/media/hearthwake-shot2.jpg public/media/hearthwake-trailer.mp4
git checkout $CGV -- public/games/chaos-gambit.html public/media/chaos-gambit-cover.jpg public/media/chaos-gambit-shot1.jpg public/media/chaos-gambit-shot2.jpg public/media/chaos-gambit-trailer.mp4 public/media/chaos-gambit-hype.mp4 public/media/chaos-gambit-calm.mp4 public/media/chaos-gambit-tension.mp4 public/media/chaos-gambit-rush.mp4 public/media/chaos-gambit-chaostheme.mp4 public/media/chaos-gambit-dance-yours.mp4
python3 - <<'PYEOF'
# the Pulse Tokens' vault: import, export and route TokenVault in the worker, and bind it with its own migration
p='build-worker.py'; s=open(p).read()
a="import { DeliveryRoom, deliveryApi } from './delivery-rooms.js';\n"; assert s.count(a)==2
s=s.replace(a, a+"import { TokenVault, tokenApi } from './pulse-token.js';\n").replace('ArrowwoodBank, DeliveryRoom };', 'ArrowwoodBank, DeliveryRoom, TokenVault };')
a="      if (new URL(request.url).pathname === '/api/delivery/ws'"; assert s.count(a)==1
s=s.replace(a, "      if (/^\\/api\\/token(\\/[a-z\\/]*)?$/.test(new URL(request.url).pathname) && env.TOKENS) return tokenApi(request, env, ctx);\n"+a)
open(p,'w').write(s)
p='wrangler.toml'; s=open(p).read(); assert 'TokenVault' not in s and 'tag = "v11"' in s and 'tag = "v12"' not in s
s=s.rstrip('\n')+'\n\n# PULSE TOKENS (pulse-token.js): one Durable Object holds the only two Pulse Tokens and each account\'s last roll\n[[durable_objects.bindings]]\nname = "TOKENS"\nclass_name = "TokenVault"\n\n[[migrations]]\ntag = "v12"\nnew_sqlite_classes = ["TokenVault"]\n'
open(p,'w').write(s)
PYEOF
python3 - <<'PYEOF'
# Orbitrary's answer tally: import, export and route OrbitTally in the worker, and bind it with its own migration
p='build-worker.py'; s=open(p).read()
a="import { TokenVault, tokenApi } from './pulse-token.js';\n"; assert s.count(a)==2
s=s.replace(a, a+"import { OrbitTally, orbitApi } from './orbit-answers.js';\n").replace('DeliveryRoom, TokenVault };', 'DeliveryRoom, TokenVault, OrbitTally };')
a="      if (new URL(request.url).pathname === '/api/delivery/ws'"; assert s.count(a)==1
s=s.replace(a, "      if (/^\\/api\\/orbit\\/(answer|day)$/.test(new URL(request.url).pathname) && env.ORBIT) return orbitApi(request, env);\n"+a)
open(p,'w').write(s)
p='wrangler.toml'; s=open(p).read(); assert 'OrbitTally' not in s and 'tag = "v12"' in s and 'tag = "v13"' not in s
s=s.rstrip('\n')+'\n\n# ORBITRARY (orbit-answers.js): one Durable Object counts how many players gave each answer to each daily prompt\n[[durable_objects.bindings]]\nname = "ORBIT"\nclass_name = "OrbitTally"\n\n[[migrations]]\ntag = "v13"\nnew_sqlite_classes = ["OrbitTally"]\n'
open(p,'w').write(s)
PYEOF
DIR="$DIR" REPO="$REPO" python3 - <<'EOF'
import os, json
DIR=os.environ['DIR']; p='public/index.html'; s=open(p,encoding='utf8').read()
k="  {\n    id: 'paper-plane-glide',"; s=s.replace(k, open(DIR+'/ppg2-entry.txt',encoding='utf8').read()+k)
k="  {\n    id: 'paper-plane-glide-2',"; s=s.replace(k, open(DIR+'/dp-entry.txt',encoding='utf8').read()+k)
k="  {\n    id: 'mythic-armies',"; assert s.count(k)==1; s=s.replace(k, open(DIR+'/dd-entry-v2.txt',encoding='utf8').read()+k)   # Dicedelve, newest first
k="  {\n    id: 'dicedelve',"; assert s.count(k)==1; s=s.replace(k, open(DIR+'/delivery-entry.txt',encoding='utf8').read()+k)   # Delivery Disaster, newest first
k="  {\n    id: 'delivery-disaster',"; assert s.count(k)==1; s=s.replace(k, open(DIR+'/cb-entry.txt',encoding='utf8').read()+k)   # Critter Breeder, newest first
k="  {\n    id: 'critter-breeder',"; assert s.count(k)==1; s=s.replace(k, open(DIR+'/ko-entry.txt',encoding='utf8').read()+k)   # Keep Out!, newest first
k="  {\n    id: 'keep-out',"; assert s.count(k)==1; s=s.replace(k, open(DIR+'/lh-entry.txt',encoding='utf8').read()+k)   # Lighthouse Keeper Rush, newest first
k="  {\n    id: 'lighthouse-keeper-rush',"; assert s.count(k)==1; s=s.replace(k, open(DIR+'/bf-entry.txt',encoding='utf8').read()+k)   # Blastfield, newest first
k="  {\n    id: 'blastfield',"; assert s.count(k)==1; s=s.replace(k, open(DIR+'/bh-entry.txt',encoding='utf8').read()+k)   # Burnhollow, newest first
k="  {\n    id: 'burnhollow',"; assert s.count(k)==1; s=s.replace(k, open(DIR+'/pc-entry.txt',encoding='utf8').read()+k)   # Pulse Chests, newest first
k="  {\n    id: 'pulse-chests',"; assert s.count(k)==1; s=s.replace(k, open(DIR+'/orb-entry.txt',encoding='utf8').read()+k)   # Orbitrary, newest first
k="  {\n    id: 'orbitrary',"; assert s.count(k)==1; s=s.replace(k, open(DIR+'/fob-entry.txt',encoding='utf8').read()+k)   # Fusion or Bust, newest first
k="  {\n    id: 'fusion-or-bust',"; assert s.count(k)==1; s=s.replace(k, open(DIR+'/cg-entry.txt',encoding='utf8').read()+k)   # Chaos Gambit, newest first
k="  {\n    id: 'pulse-chests',"; assert s.count(k)==1; s=s.replace(k, open(DIR+'/sd-entry.txt',encoding='utf8').read()+k)   # Sunset Dash
k="  {\n    id: 'chaos-gambit',"; assert s.count(k)==1; s=s.replace(k, open(DIR+'/sk-entry.txt',encoding='utf8').read()+k)   # Skybreak, newest first
# HEARTHWAKE OFF: k='  {\n    id: "skybreak",'; assert s.count(k)==1; s=s.replace(k, open(DIR+'/hw-entry.txt',encoding='utf8').read()+k)   # Hearthwake, newest first
k='  {\n    id: "skybreak",'; assert s.count(k)==1; s=s.replace(k, open(DIR+'/fe-entry.txt',encoding='utf8').read()+k)   # Fake Exhibit, newest first
k="  {\n    id: 'fake-exhibit',"; assert s.count(k)==1; s=s.replace(k, open(DIR+'/wof-entry.txt',encoding='utf8').read()+k)   # Write or Flight, newest first
k="  {\n    id: 'write-or-flight',"; assert s.count(k)==1; s=s.replace(k, open(DIR+'/watts-entry.txt',encoding='utf8').read()+k)   # Let There Be Watts, newest first
k="  {\n    id: 'let-there-be-watts',"; assert s.count(k)==1; s=s.replace(k, open(DIR+'/garden-entry.txt',encoding='utf8').read()+k)   # Nobody's Garden, newest first
# LOST LUGGAGE OFF: k="  {\n    id: 'fake-exhibit',"; assert s.count(k)==1; s=s.replace(k, open(DIR+'/ll-entry.txt',encoding='utf8').read()+k)   # Lost Luggage, newest first
h=open(os.environ['REPO']+'/pulsebox/public/index.html',encoding='utf8').read()   # hub cloud-save guard from the branch
i=h.index("  const mine = k => k && !k.startsWith('firebase:')"); j=h.index("  function localData()")
i2=s.index("  const mine = k => k && !k.startsWith('firebase:')"); j2=s.index("  function localData()"); s=s[:i2]+h[i:j]+s[j2:]
for a,b in [("      if (str !== JSON.stringify(cloud.data || {})) t = (await call('PUT', { data: merged })).t;","      const up = fitCloud(merged, cloud.data || {});\n      if (JSON.stringify(up) !== JSON.stringify(cloud.data || {})) t = (await putSafe(up)).t;\n      A.cloudData = up;"),
            ("    try { setState('busy'); const r = await call('PUT', { data: d }); lastPushed = str;","    try { setState('busy'); const up = fitCloud(d, A.cloudData || {}), r = await putSafe(up); A.cloudData = up; lastPushed = str;")]:
    assert s.count(a)==1; s=s.replace(a,b)
s=s.replace('Ten agents with ultimates','Eleven agents with ultimates').replace('one of ten agents','one of eleven agents')   # Duelpoint's eleventh agent
open(p,'w',encoding='utf8').write(s)
p='public/games-added.json'; d=json.loads(open(p).read())
d.update({'nobodys-garden':'2026-12-25T15:36:14','let-there-be-watts':'2026-12-25T04:10:23','write-or-flight':'2026-12-25T01:54:42','cluck-launch-2':'2026-11-23T18:30:00','paper-plane-glide-2':'2026-11-26T16:00:00','mythic-armies':'2026-11-29T00:00:00','dicedelve':'2026-12-03T12:00:00','delivery-disaster':'2026-12-03T20:00:00','critter-breeder':'2026-12-04T14:00:00','keep-out':'2026-12-09T12:00:00','lighthouse-keeper-rush':'2026-12-09T18:00:00','blastfield':'2026-12-13T18:00:00','burnhollow':'2026-12-13T22:00:00','pulse-chests':'2026-12-19T18:00:00','orbitrary':'2026-12-21T18:00:00','fusion-or-bust':'2026-12-21T20:00:00','chaos-gambit':'2026-12-21T21:00:00','sunset-dash':'2026-12-20T12:00:00','skybreak':'2026-12-22T12:00:00','fake-exhibit':'2026-12-24T15:00:00'})
open(p,'w').write(json.dumps(dict(sorted(d.items())), indent=1)+'\n')
EOF
python3 "$DIR/hub-tidy.py" public/index.html   # a tidier home page: topic chips up top, slim cards, fewer rows and no repeats
python3 "$DIR/hub-token.py" public/index.html   # Pulse Tokens: two spinning tokens on pedestals near the top of the home page
python3 "$DIR/hub-ads.py" hub public/index.html   # AdSense banners among the hub's game rows, child-directed (off until ads.conf has IDs)
python3 "$DIR/hub-season.py" public/index.html   # seasonal themes (pulsebox/season): Christmas Dec 1 to Jan 5, by the visitor's local date
python3 "$DIR/hub-boxes.py" public/index.html   # no Daily Challenge and Elite Games boxes on the home page
sed -i "s/account you use on Pulseform\./account you use on Pulsebox./; s/Use your Pulseform account\./Use your Pulsebox account./" public/index.html && grep -q 'Use your Pulsebox account' public/index.html   # sign-in box says Pulsebox
rm -rf /tmp/pbx-av-src && mkdir -p /tmp/pbx-av-src && git -C "$REPO" archive $AVV pulsebox/avatar-studio pulsebox/tools/build-avatar-studio.mjs | tar -x -C /tmp/pbx-av-src
node /tmp/pbx-av-src/pulsebox/tools/build-avatar-studio.mjs --out "$WT/pulsebox/public/avatar-studio.html"   # the avatar creator (step by step, then the full studio) at /avatar-studio.html?site=1
git -C "$REPO" show $AVV:pulsebox/public/media/avatar-crew.webp > public/media/avatar-crew.webp
python3 /tmp/pbx-av-src/pulsebox/avatar-studio/site/hub-avatar.py public/index.html   # "Make your avatar" banner at the top of the home page, avatar on the account button and profile
sed -i "s/'picks.html', 'dp-admin.html'\]/'picks.html', 'dp-admin.html', 'avatar-studio.html']/" build-worker.py && grep -q "'avatar-studio.html'" build-worker.py
cp "$DIR/../../players.js" players.js   # usernames and the leaderboard, with avatars (this branch's copy)
git -C "$REPO" show $LBW:pulsebox/tools/leaderboard-ways/lb-ways.py > /tmp/pbx-lb-ways.py && python3 /tmp/pbx-lb-ways.py public/index.html players.js   # the leaderboard's "How the Pulse Score works": clearer, five more ways, which games
python3 "$DIR/beyond-arena.py" api.js   # Legend Maker Arena: ratings to 105, legends past 99 meet each other first
python3 "$DIR/family-flag.py" api.js   # Duelpoint: family friendly mode for everyone, switched by the owner's code
python3 "$DIR/dp-admin.py" api.js   # Duelpoint: gifts to a player's gift ID, redeem codes and live events, run from public/dp-admin.html
python3 "$DIR/rooms-sleep.py" api.js   # multiplayer rooms sleep between messages, so idle rooms cost nothing
python3 "$DIR/rooms-hub.py" api.js   # every Blastfield match shares one room, so many matches cost one room's time
git -C "$REPO" show $RCP:pulsebox/tools/room-caps/room-caps.py > /tmp/pbx-room-caps.py && python3 /tmp/pbx-room-caps.py .   # each of those games gets 2 hours of server time a day, so none can run up a bill
node "$DIR/../mp-menu.mjs" public/games   # the shared multiplayer menu (src/lib/mp.js): every game gets the current one, whatever version its own commit carries
python3 build-worker.py --embedded | tail -1
sed -i 's/?v=63ae631d/?v=ed0a37a9/g' worker.js
AVV=$AVV REV=$REV DP=$DP PPG2=$PPG2 DDV=$DDV DDI=$DDI CBV=$CBV KOV=$KOV LHV=$LHV BFV=$BFV BHV=$BHV PCV=$PCV ORV=$ORV FBV=$FBV CGV=$CGV HWV=$HWV FEV=$FEV WFV=$WFV LWV=$LWV NGV=$NGV LLV=$LLV SDV=$SDV SKV=$SKV python3 - <<'EOF'
import os, json
p='worker.js'; s=open(p).read(); a="const get = () => fetch(CDN + path,"; assert s.count(a)==1
pins={'/media/duelpoint-cover.jpg':'ed0a37a950df281bbc0bd44da610d13a7a2963ec','/media/duelpoint-trailer.mp4':'6b256f1914ad74332a06f0dbad37d14a32eea970'}
for m in ['cover.jpg','shot1.jpg','shot2.jpg','trailer.mp4']:
    pins['/media/cluck-launch-2-'+m]=os.environ['REV']; pins['/media/ppg2-'+m]=os.environ['PPG2']; pins['/media/mythic-armies-'+m]=os.environ['DP']; pins['/media/dicedelve-'+m]=os.environ['DDV']; pins['/media/delivery-disaster-'+m]=os.environ['DDI']; pins['/media/critter-breeder-'+m]=os.environ['CBV']; pins['/media/keep-out-'+m]=os.environ['KOV']; pins['/media/lighthouse-keeper-rush-'+m]=os.environ['LHV']; pins['/media/blastfield-'+m]=os.environ['BFV']; pins['/media/burnhollow-'+m]=os.environ['BHV']; pins['/media/pulse-chests-'+m]=os.environ['PCV']; pins['/media/orbitrary-'+m]=os.environ['ORV']; pins['/media/fusion-or-bust-'+m]=os.environ['FBV']; pins['/media/chaos-gambit-'+m]=os.environ['CGV']; pins['/media/fake-exhibit-'+m]=os.environ['FEV']; pins['/media/write-or-flight-'+m]=os.environ['WFV']; pins['/media/let-there-be-watts-'+m]=os.environ['LWV']; pins['/media/nobodys-garden-'+m]=os.environ['NGV']
pins['/media/avatar-crew.webp']=os.environ['AVV']   # the avatar banner's picture
for m in ['cover.jpg','shot1.jpg','shot2.jpg']: pins['/media/sunset-dash-'+m]=os.environ['SDV']; pins['/media/skybreak-'+m]=os.environ['SKV']
for m in ['hype','calm','tension','rush','chaostheme','dance-yours']: pins['/media/chaos-gambit-'+m+'.mp4']=os.environ['CGV']   # Chaos Gambit's hype loop (CC0), served from the game's own commit
# media comes from jsDelivr pinned to a commit; jsDelivr refuses some files (repo over its 50 MB limit), so GitHub raw is the fallback
s=s.replace(a, "const PIN = "+json.dumps(pins)+"; const RAW = 'https://raw.githubusercontent.com/Pulseform1/pulseform/' + (PIN[path] || '63ae631d026740a47a509a8088592691589f3470') + '/pulsebox/public'; const getRaw = () => fetch(RAW + path, { headers: range ? { range } : {}, cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 2592000, '300-599': 0 } } }); const get = () => fetch((PIN[path] ? CDN.replace('63ae631d026740a47a509a8088592691589f3470', PIN[path]) : CDN) + path,")
b="let upstream = await get(); if (!upstream.ok && upstream.status !== 416) upstream = await get();"; assert s.count(b)==1
s=s.replace(b, b+" if (!upstream.ok && upstream.status !== 416) upstream = await getRaw();")
s=s.replace('media/duelpoint-trailer.mp4?v=ed0a37a9','media/duelpoint-trailer.mp4?v=6b256f19')
for m in ['cover.jpg','shot1.jpg','shot2.jpg','trailer.mp4']:
    s=s.replace('media/cluck-launch-2-%s?v=ed0a37a9'%m,'media/cluck-launch-2-%s?v=%s'%(m,os.environ['REV'][:8])).replace('media/mythic-armies-%s?v=ed0a37a9'%m,'media/mythic-armies-%s?v=%s'%(m,os.environ['DP'][:8])).replace('media/dicedelve-%s?v=ed0a37a9'%m,'media/dicedelve-%s?v=%s'%(m,os.environ['DDV'][:8])).replace('media/delivery-disaster-%s?v=ed0a37a9'%m,'media/delivery-disaster-%s?v=%s'%(m,os.environ['DDI'][:8])).replace('media/critter-breeder-%s?v=ed0a37a9'%m,'media/critter-breeder-%s?v=%s'%(m,os.environ['CBV'][:8])).replace('media/keep-out-%s?v=ed0a37a9'%m,'media/keep-out-%s?v=%s'%(m,os.environ['KOV'][:8])).replace('media/lighthouse-keeper-rush-%s?v=ed0a37a9'%m,'media/lighthouse-keeper-rush-%s?v=%s'%(m,os.environ['LHV'][:8])).replace('media/blastfield-%s?v=ed0a37a9'%m,'media/blastfield-%s?v=%s'%(m,os.environ['BFV'][:8])).replace('media/burnhollow-%s?v=ed0a37a9'%m,'media/burnhollow-%s?v=%s'%(m,os.environ['BHV'][:8])).replace('media/pulse-chests-%s?v=ed0a37a9'%m,'media/pulse-chests-%s?v=%s'%(m,os.environ['PCV'][:8])).replace('media/orbitrary-%s?v=ed0a37a9'%m,'media/orbitrary-%s?v=%s'%(m,os.environ['ORV'][:8])).replace('media/fusion-or-bust-%s?v=ed0a37a9'%m,'media/fusion-or-bust-%s?v=%s'%(m,os.environ['FBV'][:8])).replace('media/chaos-gambit-%s?v=ed0a37a9'%m,'media/chaos-gambit-%s?v=%s'%(m,os.environ['CGV'][:8])).replace('media/fake-exhibit-%s?v=ed0a37a9'%m,'media/fake-exhibit-%s?v=%s'%(m,os.environ['FEV'][:8])).replace('media/write-or-flight-%s?v=ed0a37a9'%m,'media/write-or-flight-%s?v=%s'%(m,os.environ['WFV'][:8])).replace('media/let-there-be-watts-%s?v=ed0a37a9'%m,'media/let-there-be-watts-%s?v=%s'%(m,os.environ['LWV'][:8])).replace('media/nobodys-garden-%s?v=ed0a37a9'%m,'media/nobodys-garden-%s?v=%s'%(m,os.environ['NGV'][:8]))
for m in ['cover.jpg','shot1.jpg','shot2.jpg']: s=s.replace('media/sunset-dash-%s?v=ed0a37a9'%m,'media/sunset-dash-%s?v=%s'%(m,os.environ['SDV'][:8])).replace('media/skybreak-%s?v=ed0a37a9'%m,'media/skybreak-%s?v=%s'%(m,os.environ['SKV'][:8]))
open(p,'w').write(s)
EOF
python3 "$DIR/seo-worker.py" worker.js
python3 "$DIR/hub-ads.py" worker worker.js   # /ads.txt for AdSense (off until ads.conf has IDs)
node --check worker.js
echo "built $WT/pulsebox/worker.js"
