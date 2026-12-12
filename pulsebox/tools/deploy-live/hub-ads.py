#!/usr/bin/env python3
"""Banner ads on the live hub page, from Google AdSense, set up as child-directed (age treatment: child), so Google
serves only non-personalised, family-safe ads with no remarketing. Games are never touched: only the home page.
Off until tools/deploy-live/ads.conf has a publisher ID and an ad unit ID.
  python3 hub-ads.py hub public/index.html     two banner spots among the game rows, and the AdSense script
  python3 hub-ads.py worker worker.js          /ads.txt (Google checks it to trust the site's ads)"""
import os, re, sys
conf = {}
for line in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ads.conf'), encoding='utf8'):
    line = line.strip()
    if line and not line.startswith('#') and '=' in line: k, v = line.split('=', 1); conf[k.strip()] = v.strip()
client, slot = conf.get('client', ''), conf.get('slot', '')
if not client and not slot: print('ads: off (no IDs in ads.conf)'); sys.exit(0)
assert re.fullmatch(r'ca-pub-\d{16}', client), 'ads.conf: client must look like ca-pub-1234567890123456'
assert not slot or re.fullmatch(r'\d{6,12}', slot), 'ads.conf: slot must be the ad unit ID, digits only'
mode, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf8').read()
if mode == 'hub':
    assert 'id="shelves"' in s, 'hub-ads: page layout changed'
    meta = f'<meta name="google-adsense-account" content="{client}">\n'   # how AdSense recognises the site
    head = f'<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={client}" crossorigin="anonymous"></script>\n'
    css = """<style>
  .pbx-ad { margin: 4px auto; max-width: 970px; width: 100%; text-align: center; }
  .pbx-ad small { display: block; font: 600 11px/1.6 system-ui, sans-serif; letter-spacing: .08em; text-transform: uppercase; opacity: .55; }
  .pbx-ad ins { display: block; min-height: 90px; }
  .pbx-ad:has(ins[data-ad-status="unfilled"]) { display: none; }
</style>
"""
    js = f"""<script>
/* banner ads between the game rows (after the 3rd and 7th). The rows are redrawn when you search or pick a topic, so the
   two ad spots are kept and put back each time; each one asks Google for an ad only once. Child-directed: no tracking. */
(function () {{
  var box = document.getElementById('shelves'); if (!box) return;
  var ads = [3, 7].map(function () {{ var d = document.createElement('div'); d.className = 'pbx-ad'; d.setAttribute('aria-label', 'Advertisement');
    d.innerHTML = '<small>Advertisement</small><ins class="adsbygoogle" data-ad-client="{client}" data-ad-slot="{slot}" data-ad-format="horizontal" data-full-width-responsive="true" data-tag-for-age-treatment="1"></ins>'; d.asked = false; return d; }});
  function place() {{
    var rows = Array.prototype.filter.call(box.children, function (e) {{ return e.className.indexOf('pbx-ad') < 0; }});
    [3, 7].forEach(function (n, i) {{ var d = ads[i], at = rows[n - 1]; if (!at) {{ if (d.parentNode) d.parentNode.removeChild(d); return; }}
      if (at.nextSibling !== d) box.insertBefore(d, at.nextSibling);
      if (!d.asked) {{ d.asked = true; try {{ (window.adsbygoogle = window.adsbygoogle || []).push({{}}); }} catch (e) {{}} }} }});
  }}
  var busy = false; new MutationObserver(function () {{ if (busy) return; busy = true; requestAnimationFrame(function () {{ place(); busy = false; }}); }}).observe(box, {{ childList: true }});
  place();
}})();
</script>
"""
    if not slot:   # no ad unit yet: only the account tag, so AdSense can review the site; no banners
        if 'google-adsense-account' not in s: m = re.search(r'<meta charset[^>]*>\n?', s); at = m.end() if m else 0; s = s[:at] + meta + s[at:]
        open(p, 'w', encoding='utf8').write(s); print('ads: account tag only (no ad unit yet)'); sys.exit(0)
    head = meta + head
    if 'pagead2.googlesyndication.com' not in s:
        m = re.search(r'<meta charset[^>]*>\n?', s); at = m.end() if m else 0   # (the hub leaves out <head> and <body>)
        s = s[:at] + head + css + s[at:]; i = s.rindex('</body>') if '</body>' in s else len(s); s = s[:i] + js + s[i:]
    open(p, 'w', encoding='utf8').write(s); print('ads: banners on the hub for', client)
elif mode == 'worker':
    anchor = "  async page(request, path) {\n    if (path === '/') path = '/index.html';\n"
    assert s.count(anchor) == 1, 'hub-ads: page() anchor not found'
    pub = client.replace('ca-', '')
    add = anchor + "    if (path === '/ads.txt') return new Response(request.method === 'HEAD' ? null : 'google.com, " + pub + ", DIRECT, f08c47fec0942fa0\\n', { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600', 'x-content-type-options': 'nosniff' } });\n"
    if "'/ads.txt'" not in s: s = s.replace(anchor, add)
    open(p, 'w', encoding='utf8').write(s); print('ads: /ads.txt added to', p)
