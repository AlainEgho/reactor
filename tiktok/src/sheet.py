import sys,glob,os
from PIL import Image,ImageDraw
W='D:/supa/tiktok/work/'
out=sys.argv[1]; w=int(sys.argv[2]); rows=[]
for s in sys.argv[3:]:
    s,_,step=s.partition(':'); fs=sorted(glob.glob(W+f'stills/{s}/*.jpg'))[::int(step or 1)]
    ims=[]
    for f in fs:
        im=Image.open(f).resize((w,w*16//9)); ImageDraw.Draw(im).text((5,5),f'{s} {int(os.path.basename(f)[:4])/60:.2f}',fill='white',stroke_width=2,stroke_fill='black'); ims.append(im)
    rows.append(ims)
sheet=Image.new('RGB',(w*max(map(len,rows)),w*16//9*len(rows)))
for y,r in enumerate(rows):
    for x,im in enumerate(r): sheet.paste(im,(x*w,y*w*16//9))
sheet.save(W+out,quality=88)
