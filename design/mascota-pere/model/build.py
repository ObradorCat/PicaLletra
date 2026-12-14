import json,math,sys
import os,copy,xml.etree.ElementTree as ET
HERE=os.path.dirname(os.path.abspath(__file__))
ROOT=os.path.abspath(os.path.join(HERE,'..','..','..'))
T=json.load(open(os.path.join(HERE,'traced.json')))
OUTDIR=os.path.join(ROOT,'public','mascot','pere')
INK='#1B1410'; HAIR='#2E1F19'; HOOD='#2E1F19'; HOOD2='#3A2A22'; SKIN='#FBC082'; SKIN2='#F2A86E'
BLUSH='#F08A6A'; TONGUE='#F2775A'; GOLD='#FFC531'; WHITE='#FFF8EF'; RED='#FF4A1C'
SW=11  # main outline
def capsule(x1,y1,x2,y2,r1,r2):
    a=math.atan2(y2-y1,x2-x1); pts=[]
    for i in range(13):
        t=a-math.pi/2+math.pi*i/12; pts.append((x2+r2*math.cos(t),y2+r2*math.sin(t)))
    for i in range(13):
        t=a+math.pi/2+math.pi*i/12; pts.append((x1+r1*math.cos(t),y1+r1*math.sin(t)))
    return 'M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in pts)+'Z'

ln=f'fill="none" stroke="{INK}" stroke-linecap="round" stroke-linejoin="round"'
fo=f'stroke="{INK}" stroke-width="{SW}" stroke-linejoin="round" stroke-linecap="round"'
SH=(602,548); EL=(702,700); WR=(652,628)
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="120 0 760 760" id="pere" role="img" aria-labelledby="pere-title">
<title id="pere-title">En Pere, la mascota de Picalletra</title>
<!-- Model mestre. Esquerra/dreta = des del punt de vista d'en Pere (l'arracada és a la seva orella dreta). d'en Pere. Cada <g data-part> és una peça del rig; data-pivot = punt de gir (coordenades del viewBox). -->
<g id="pere-root" data-part="root" data-pivot="450 760">
<g id="body" data-part="body" data-pivot="450 760">
  <g id="torso" data-part="torso" data-pivot="450 700">
    <path id="hoodie" d="M150 760C160 690 190 600 232 545C262 505 300 478 352 470L420 462L470 470L548 462C600 470 640 500 660 540C690 600 720 680 732 760Z" fill="{HOOD}" {fo}/>
    <path id="hood-back" d="M228 552C232 492 276 440 346 428C392 420 414 446 412 480L404 560C360 520 290 520 228 552Z" fill="{HOOD2}" {fo}/>
    <path id="hood-front" d="M596 524C612 480 590 446 544 440C514 436 496 452 496 478L494 522C530 506 570 510 596 524Z" fill="{HOOD2}" {fo}/>
    
    <g id="hoodie-strings" data-part="hoodie-strings" data-pivot="452 540">
      <g id="string-right" data-pivot="425 545"><path d="M425 545C421 585 420 620 418 652" {ln} stroke-width="17"/><path d="M425 545C421 585 420 620 418 652" fill="none" stroke="{WHITE}" stroke-width="7" stroke-linecap="round"/></g>
      <g id="string-left" data-pivot="484 545"><path d="M484 545C488 585 490 615 494 646" {ln} stroke-width="17"/><path d="M484 545C488 585 490 615 494 646" fill="none" stroke="{WHITE}" stroke-width="7" stroke-linecap="round"/></g>
    </g>
    <path d="M300 640C296 680 290 720 288 760M590 610C600 650 608 700 610 740" {ln} stroke-width="6" opacity=".55"/>
  </g>
  <g id="neck" data-part="neck" data-pivot="452 470">
    <path d="M408 420L410 474L452 548L494 474L496 420Z" fill="{SKIN}" {fo}/>
    <path d="M414 470L452 540L490 470" fill="{SKIN2}" opacity=".55"/>
  </g>
  <g id="head" data-part="head" data-pivot="452 462">
    <path id="head-shape" d="{T['head']}" fill="{SKIN}" {fo}/>
    <g id="ear-right" data-part="ear-right">
      <path d="M318 352C302 340 290 350 296 366C300 378 316 380 322 392" {ln} stroke-width="8"/>
    </g>
    <g id="earring" data-part="earring" data-pivot="334 408">
      <circle cx="334" cy="422" r="11" fill="none" stroke="{INK}" stroke-width="14"/>
      <circle cx="334" cy="422" r="11" fill="none" stroke="{GOLD}" stroke-width="6"/>
    </g>
    <g id="cheeks" data-part="cheeks">
      <ellipse cx="404" cy="322" rx="30" ry="18" fill="{BLUSH}" opacity=".45"/>
      <ellipse cx="590" cy="300" rx="20" ry="16" fill="{BLUSH}" opacity=".45"/>
      <g fill="{BLUSH}"><circle cx="390" cy="324" r="3.5"/><circle cx="404" cy="316" r="3.5"/><circle cx="410" cy="330" r="3.5"/><circle cx="584" cy="296" r="3"/><circle cx="594" cy="306" r="3"/></g>
    </g>
    <g id="face" data-part="face">
      <g id="eyes" data-part="eyes">
        <g id="eyes-open" data-face="eyes-open">
          <ellipse id="eye-right" cx="430" cy="272" rx="13" ry="22" fill="{INK}" data-pivot="430 272"/>
          <ellipse id="eye-left" cx="546" cy="256" rx="12" ry="22" fill="{INK}" data-pivot="546 256"/>
          
        </g>
        <g id="eyes-closed" data-face="eyes-closed" style="display:none">
          <path d="M414 276Q430 290 446 274M531 260Q546 274 561 258" {ln} stroke-width="9"/>
        </g>
        <g id="eyes-happy" data-face="eyes-happy" style="display:none">
          <path d="M412 280Q430 254 448 280M528 264Q546 238 564 264" {ln} stroke-width="9"/>
        </g>
      </g>
      <g id="brows" data-part="brows">
        <g id="brows-neutral" data-face="brows-neutral">
          <path id="brow-right" d="M384 214Q398 200 412 208Q424 214 436 204" {ln} stroke-width="10" data-pivot="410 208"/>
          <path id="brow-left" d="M516 198Q536 180 556 196" {ln} stroke-width="10" data-pivot="536 192"/>
        </g>
        <g id="brows-happy" data-face="brows-happy" style="display:none">
          <path d="M386 206Q408 188 434 198M516 186Q538 170 560 186" {ln} stroke-width="10"/>
        </g>
        <g id="brows-worried" data-face="brows-worried" style="display:none">
          <path d="M386 206Q410 206 434 192M516 184Q538 194 560 198" {ln} stroke-width="10"/>
        </g>
      </g>
      <g id="mouths" data-part="mouth">
        <g id="mouth-smile" data-face="mouth-smile">
          <path d="M446 336C480 334 530 328 568 320C574 360 552 404 512 410C474 414 450 380 446 336Z" fill="{INK}" {fo}/>
          <path d="M466 388C480 366 530 360 552 374C544 396 524 404 506 404C488 404 474 398 466 388Z" fill="{TONGUE}"/>
        </g>
        <g id="mouth-rest" data-face="mouth-rest" style="display:none">
          <path d="M462 350Q508 380 556 340" {ln} stroke-width="10"/>
        </g>
        <g id="mouth-talk-01" data-face="mouth-talk-01" style="display:none">
          <path d="M466 344C496 342 530 338 552 334C552 362 536 380 510 382C486 384 468 368 466 344Z" fill="{INK}" {fo}/>
          <path d="M480 372C494 360 526 358 540 366C532 378 520 382 508 382C496 382 486 378 480 372Z" fill="{TONGUE}"/>
        </g>
        <g id="mouth-talk-02" data-face="mouth-talk-02" style="display:none">
          <ellipse cx="508" cy="360" rx="22" ry="26" fill="{INK}" {fo}/>
          <path d="M492 374Q508 364 524 374Q518 384 508 384Q498 384 492 374Z" fill="{TONGUE}"/>
        </g>
        <g id="mouth-o" data-face="mouth-o" style="display:none">
          <ellipse cx="508" cy="358" rx="15" ry="18" fill="{INK}" {fo}/>
        </g>
      </g>
    </g>
    <g id="hair" data-part="hair" data-pivot="452 300">
      <path id="hair-shape" d="{T['hair']}" fill="{HAIR}" {fo}/>
      <path d="M300 170C330 150 350 168 352 200M420 110C440 120 446 150 440 170M500 100C520 110 540 130 548 156M268 232C290 228 306 244 310 270" {ln} stroke-width="6"/>
    </g>
  </g>
  <g id="arm-upper-left" data-part="arm-upper-left" data-pivot="{SH[0]} {SH[1]}">
    <path d="{capsule(*SH,*EL,52,44)}" fill="{HOOD}" {fo}/>
    <path d="M640 560C660 600 672 630 690 660" {ln} stroke-width="6" opacity=".5"/>
    <g id="arm-lower-left" data-part="arm-lower-left" data-pivot="{EL[0]} {EL[1]}">
      <path d="{capsule(*EL,*WR,44,36)}" fill="{HOOD}" {fo}/>
      <path id="cuff" d="M{WR[0]-30} {WR[1]-14}L{WR[0]+22} {WR[1]+28}" {ln} stroke-width="6" opacity=".6"/>
      <g id="hand-left" data-part="hand-left" data-pivot="{WR[0]} {WR[1]}">
        <g id="phone" data-part="phone" data-pivot="614 560">
          <g transform="rotate(-8 614 546)">
          <rect x="576" y="472" width="76" height="140" rx="16" fill="#2A201C" {fo}/>
          <circle cx="598" cy="498" r="8" fill="{RED}"/>
          <circle cx="598" cy="524" r="5" fill="#4A3A33"/>
          </g>
        </g>
        <path id="palm" d="M612 640C600 616 610 590 634 582L668 576C690 580 694 604 688 626C680 650 656 662 636 660C624 658 616 650 612 640Z" fill="{SKIN}" {fo}/>
        <path id="finger-1" d="{capsule(672,560,604,558,13,12)}" fill="{SKIN}" {fo}/>
        <path id="finger-2" d="{capsule(676,584,604,582,13,12)}" fill="{SKIN}" {fo}/>
        <path id="finger-3" d="{capsule(674,608,610,606,13,12)}" fill="{SKIN}" {fo}/>
      </g>
    </g>
  </g>
</g>
</g>
</svg>'''

svg=svg.replace('<path d="M300 640C296','<path id="hoodie-folds" d="M300 640C296')
open(os.path.join(OUTDIR,'model','pere-master.svg'),'w').write(svg)

# --- Peces soltes: cada peça amb el mateix viewBox, sense les peces filles ---
NS='http://www.w3.org/2000/svg'; ET.register_namespace('',NS)
root=ET.fromstring(svg)
def find(i): return next(e for e in root.iter() if e.get('id')==i)
def export(i,folder,name,strip_children=True):
    e=copy.deepcopy(find(i))
    if strip_children:
        for parent in list(e.iter()):
            for ch in list(parent):
                if ch.get('data-part') and ch is not e: parent.remove(ch)
    for x in e.iter():
        if x.get('style')=='display:none': del x.attrib['style']
    out=ET.Element('{%s}svg'%NS,{'viewBox':root.get('viewBox')}); out.append(e)
    ET.ElementTree(out).write(os.path.join(OUTDIR,'model',folder,name+'.svg'),encoding='unicode')
for i in ['torso','hoodie-strings','neck','hair','earring','arm-upper-left','arm-lower-left','hand-left','phone']:
    export(i,'parts',i)
export('head','parts','head')
for e in list(root.iter()):
    if e.get('data-face'): export(e.get('id'),'face',e.get('id'),False)

# --- Manifest del rig: pares, pivots, límits i pose de repòs ---
parts=[]
def walk(e,parent):
    for ch in e:
        if ch.get('data-part'):
            pv=ch.get('data-pivot')
            parts.append({'id':ch.get('id'),'parent':parent,'pivot':[float(v) for v in pv.split()] if pv else None})
            walk(ch,ch.get('id'))
        else: walk(ch,parent)
walk(root,None)
LIMITS={'body':[-3,3],'torso':[-3,3],'head':[-12,12],'hair':[-4,4],'earring':[-25,25],
 'arm-upper-left':[-150,20],'arm-lower-left':[-30,140],'hand-left':[-35,35],'phone':[-10,10]}
for p in parts: p['rotationLimits']=LIMITS.get(p['id'])
FACE={'eyes':['eyes-open','eyes-closed','eyes-happy'],'brows':['brows-neutral','brows-happy','brows-worried'],
 'mouth':['mouth-smile','mouth-rest','mouth-talk-01','mouth-talk-02','mouth-o']}
json.dump({'character':'En Pere','viewBox':root.get('viewBox'),
 'convention':"Esquerra/dreta des del punt de vista d'en Pere. Pivots en coordenades del viewBox. Rotació en graus; positiu = sentit horari.",
 'restPose':{p['id']:0 for p in parts if p['pivot']},'parts':parts,'face':FACE},
 open(os.path.join(OUTDIR,'rig.json'),'w'),indent=2,ensure_ascii=False)
print(len(parts),'parts')
