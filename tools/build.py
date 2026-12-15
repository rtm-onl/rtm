# Builds the rtm.onl site in the repository root from src/app.html (the same page as the Claude artifact).
# Run from anywhere: python3 tools/build.py   — then commit and push; GitHub Pages publishes in about a minute.
# Only page files are written; user data (Firestore, browsers' local storage) is never touched by a release.
import os, re, json, shutil, datetime
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src, tools = os.path.join(root, 'src'), os.path.join(root, 'tools')
s = open(os.path.join(src, 'app.html'), encoding='utf-8').read()
head = '''<title>Біоритми</title>
<meta name="description" content="Калькулятор біоритмів: фізичний, емоційний, інтелектуальний та інтуїтивний ритми на 31 день, критичні дні, баланс фаз і сумісність двох людей.">
<meta name="theme-color" content="#f2f3f7" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#090a0f" media="(prefers-color-scheme: dark)">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Біоритми">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="canonical" href="https://rtm.onl/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="rtm.onl">
<meta property="og:url" content="https://rtm.onl/">
<meta property="og:title" content="Біоритми">
<meta property="og:description" content="Чотири ритми на місяць уперед, критичні дні і сумісність двох людей.">
<meta property="og:image" content="https://rtm.onl/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Біоритми: чотири кольорові хвилі на темному фоні">
<meta property="og:locale" content="uk_UA">
<meta property="og:locale:alternate" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Біоритми">
<meta name="twitter:description" content="Чотири ритми на місяць уперед, критичні дні і сумісність двох людей.">
<meta name="twitter:image" content="https://rtm.onl/og.png">'''
assert s.count('<title>Біоритми</title>') == 1, 'title tag not found once in src/app.html'
s = s.replace('<title>Біоритми</title>', head)
cfg = json.load(open(os.path.join(tools, 'site_firebase.json')))
stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%d%H%M')
inject = ('<script>window.RTM_FIREBASE = ' + json.dumps(cfg) + ';</script>\n<script src="cloud.js?v=' + stamp + '"></script>\n'
          '<script>if (\'serviceWorker\' in navigator) addEventListener(\'load\', function () { navigator.serviceWorker.register(\'sw.js\').catch(function () {}); });</script>\n')
i = s.index('<script>', s.index('</head>'))
s = s[:i] + inject + s[i:]
open(os.path.join(root, 'index.html'), 'w', encoding='utf-8').write(s)
shutil.copy(os.path.join(tools, 'site_cloud.js'), os.path.join(root, 'cloud.js'))
sdk = re.search(r"V = '([0-9.]+)'", open(os.path.join(tools, 'site_cloud.js'), encoding='utf-8').read()).group(1)
sw = open(os.path.join(tools, 'sw.js'), encoding='utf-8').read().replace('__STAMP__', stamp).replace('__SDK__', 'https://www.gstatic.com/firebasejs/' + sdk + '/')
open(os.path.join(root, 'sw.js'), 'w', encoding='utf-8').write(sw)   # a new stamp makes browsers take the new release and drop the old saved copy
shutil.copy(os.path.join(tools, 'privacy.html'), os.path.join(root, 'privacy.html'))
shutil.copy(os.path.join(tools, 'privacy-en.html'), os.path.join(root, 'privacy-en.html'))
os.makedirs(os.path.join(root, 'fonts'), exist_ok=True)
for f in os.listdir(os.path.join(src, 'fonts')): shutil.copy(os.path.join(src, 'fonts', f), os.path.join(root, 'fonts', f))
open(os.path.join(root, 'CNAME'), 'w').write('rtm.onl\n')
open(os.path.join(root, '.nojekyll'), 'w').write('')
print('built index.html', os.path.getsize(os.path.join(root, 'index.html')), 'bytes, cloud.js v=' + stamp)
