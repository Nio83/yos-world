"""Turns the Claude artifact's page (source/artifact.html) into the website's index.html.

It only adds the Home Screen app pieces (icon, full screen, no browser bars) and swaps a few
lines of the guide that talk about the Claude page. The game itself is copied unchanged.
Run:  python3 scripts/build.py
"""
import pathlib, sys
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'source' / 'artifact.html').read_text(encoding='utf-8')

HEAD = '''<title>Yo's World</title>
<link rel="manifest" href="manifest.webmanifest">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Yo's World">
<meta name="application-name" content="Yo's World">
<meta name="theme-color" content="#1a3fd0">
<meta name="format-detection" content="telephone=no">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192.png">'''

CSS = '''/* website + Home Screen app */
html,body{overscroll-behavior:none}
@media (display-mode:standalone),(display-mode:fullscreen){#fs{display:none!important}}
:root.app #fs{display:none!important}
</style>'''

APPJS = '''<script>if(navigator.standalone||matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches)document.documentElement.classList.add('app')</script>
</head>'''

SWAPS = [
    ("<li>Open this page's chat in the Claude app on your phone.</li>",
     "<li>Open the Yo's World chat in the Claude app on your phone.</li>"),
    ("<li>Claude updates the world. Refresh this page and try it with Yo.</li>",
     "<li>Claude updates the world. Try it there first, then ask Claude: \"Put the new Yo's World on the website.\" Close and reopen the Yo's World app to get it.</li>"),
    ("Or just tell Claude in this page's chat and it can fix it right away.",
     "Or just tell Claude in the Yo's World chat and it can fix it right away."),
    ("For a bigger screen, open this page in the Claude app, or in Safari tap the aA button and choose Hide Toolbar. In Safari, tap Share, then \"Add to Home Screen\", so Yo's World opens like a real app.",
     "To make Yo's World a real app with no browser bars: open this website in Safari, tap Share, then \"Add to Home Screen\", then Add. Open it from the new Yo's World icon."),
]

out = src
def must(old, new, label):
    global out
    if old not in out:
        print('WARNING: could not find', label, '- skipped')
        return
    out = out.replace(old, new, 1)

must("<title>Yo's World</title>", HEAD, 'title')
must('</style>\n</head>', CSS + '\n' + APPJS, 'end of style')
for old, new in SWAPS:
    must(old, new, old[:40])
(root / 'index.html').write_text(out, encoding='utf-8')
print('index.html written,', len(out), 'characters')
