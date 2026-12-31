# Run inside the clean copy of the repository.
from PIL import Image,ImageEnhance
im=Image.open('D:/supa/tiktok/work/icon-a.png').convert('RGB'); k=im.width/500
im=im.crop((int(38*k),0,int(38*k)+int(444*k),int(444*k))).resize((768,768),Image.LANCZOS)
im=ImageEnhance.Brightness(ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.08)).enhance(1.05)).enhance(1.05)
im.save('icons/golden-rush.webp',quality=88,method=6)
def sub(p,pairs):
    s=open(p,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in s else '\n'
    for a,b in pairs:
        assert s.count(a)==1,(p,a,s.count(a)); s=s.replace(a,b.replace('\n',nl))
    open(p,'w',encoding='utf8',newline='').write(s)
sub('index.html',[
 ("--gap:clamp(20px,4.5vw,72px);--s:min(26vw,62dvh,420px);","--gap:clamp(16px,3vw,56px);--s:min(20.5vw,62dvh,380px);"),
 ("one icon each, in a row, or a column on an upright phone","one icon each, in a row, or two by two on an upright phone"),
 ("{.games{flex-direction:column;--gap:clamp(16px,3.6dvh,40px);--s:min(62vw,26dvh)}}","{.games{display:grid;grid-template-columns:auto auto;align-content:center;--gap:clamp(16px,5vw,44px);--s:min(41vw,36dvh)}}\n.drive{--g:255,122,60;animation-delay:.24s}"),
 ("RoboMind, Chess and The Hidden Hand</h1>","RoboMind, Chess, The Hidden Hand and Golden Gate Rush</h1>"),
 ('alt="Play The Hidden Hand"></a>','alt="Play The Hidden Hand"></a>\n    <a class="play drive" href="golden-rush/" title="Golden Gate Rush"><img src="icons/golden-rush.webp" width="768" height="768" alt="Play Golden Gate Rush"></a>')])
sub('sw.js',[("robomind-shell-v6","robomind-shell-v7"),("(santa-chess|stratego)","(santa-chess|stratego|golden-rush)"),("  './icons/hidden-hand.webp',","  './icons/hidden-hand.webp',\n  './icons/golden-rush.webp',")])
a="          cp stratego/index.html stratego/THIRD-PARTY-LICENSES.txt site/stratego/"
sub('.github/workflows/pages.yml',[("icons/hidden-hand.webp site/icons/","icons/hidden-hand.webp icons/golden-rush.webp site/icons/"),(a,a+"\n          mkdir -p site/golden-rush\n          cp golden-rush/index.html golden-rush/THIRD-PARTY-LICENSES.txt site/golden-rush/")])
# the shell lines of the workflow, to put the site together here just as GitHub will
s=open('.github/workflows/pages.yml',encoding='utf8').read().split('run: |\n')[1].split('      - uses')[0]
open('D:/supa/tiktok/work/assemble.sh','w',newline='\n').write('set -e\n'+'\n'.join(l.strip() for l in s.splitlines())+'\n')
