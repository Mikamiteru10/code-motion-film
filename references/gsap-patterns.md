# GSAP patterns for seekable films

All examples assume one paused master timeline `tl` and absolute times in seconds. Everything here survives seeking to any `t`, forwards or backwards.

## Contents
1. Kinetic words
2. Camera (pan, zoom, follow)
3. Typing code
4. Moving object on a path (with a trail)
5. Drawing lines
6. Radar sweep that "finds" things at the right moment
7. Pop-in markers with a pulse ring
8. Gate / bounce
9. Scanner that redacts text
10. Phone tap
11. Idle loops
12. Colour and state changes on SVG

## 1. Kinetic words
Split text into word spans once at build time (the template's `splitWords()` does this for `.kin` elements, keeping `<em>` colour spans), then:
```js
tl.set('#s1', {opacity:1}, at);
tl.fromTo('#s1 .w', {opacity:0, y:40, filter:'blur(8px)'},
  {opacity:1, y:0, filter:'blur(0px)', duration:.55, stagger:.09, ease:'power3.out'}, at);
tl.to('#s1', {opacity:0, duration:.5}, at + hold);
```

## 2. Camera
Put the whole set in a 1920×1080 `#world` layer with `transform-origin:0 0`. `cam(px,py,s)` returns x/y/scale that centre world point (px,py) at zoom s, clamped so no edge shows (keep s ≥ 1):
```js
tl.set('#world', cam(300,740,2.4), 0);                                     // start close
tl.to('#world', {...cam(960,540,1), duration:6, ease:'power2.inOut'}, 1.6); // pull out
tl.to('#world', {...cam(735,757,4.4), duration:1.8, ease:'power2.in'}, 8.6); // push into a window, then cut
```
To "follow" an object, tween the camera over the same span as the object's motion with a similar ease.

## 3. Typing code
Monospace font, `.type{display:inline-block;overflow:hidden;white-space:pre;width:0;vertical-align:bottom}`:
```js
const n = el.textContent.length;
tl.fromTo(el, {width:'0ch'}, {width:n+'ch', duration:1.0, ease:`steps(${n})`}, at);
```
Coloured tokens inside the span keep their colour.

## 4. Object on a path
```html
<path id="route" d="M735 757 C 760 420, 1250 110, 1600 200" fill="none" stroke="none"/>
<path id="trail" d="(same d)" fill="none" stroke="#e0456f" stroke-width="3" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
<g id="pkt" opacity="0"><circle r="22" fill="rgba(224,69,111,.25)"/><circle r="12" fill="#e0456f" filter="url(#glow)"/></g>
```
```js
gsap.registerPlugin(MotionPathPlugin);
tl.set('#pkt', {opacity:1}, at);
tl.to('#pkt', {motionPath:{path:'#route'}, duration:3, ease:'power1.inOut'}, at);
tl.to('#trail', {strokeDashoffset:0, duration:3, ease:'power1.inOut'}, at);
```
Use `to` (not `fromTo`) for motionPath; tween scale/opacity separately.

## 5. Drawing lines
Give paths `pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"` and tween `strokeDashoffset` to 0. Fade opacity with it if the path has a marker (markers ignore dashes).

## 6. Radar sweep
A big circular div centred on the source, `background: conic-gradient(rgba(19,163,174,.55) 0deg, transparent 1.5deg, transparent 285deg, rgba(19,163,174,.4) 360deg)` (bright leading edge, trail behind), masked with a radial gradient. Rotate 0→360 with `ease:'none'` over D seconds from time S. A target at angle a (clockwise from up) is reached at `S + a/360*D`:
```js
let a = Math.atan2(x-cx, -(y-cy))*180/Math.PI; if (a<0) a += 360;
const hit = S + a/360*D;   // schedule the target's reaction here
```

## 7. Pop-in marker with pulse
```js
tl.fromTo('#g1', {opacity:0, scale:0, transformOrigin:'50% 50%'}, {opacity:1, scale:1, duration:.6, ease:'back.out(3)'}, at);
tl.fromTo('#g1 .pulse', {opacity:.9, attr:{r:18}}, {opacity:0, attr:{r:70}, duration:1.2, ease:'power2.out'}, at+.1);
```
Dashed → solid ring: `attr:{'stroke-dasharray':'60 0'}`.

## 8. Gate and bounce
Slide the object to the gate, flash the gate light (`attr:{fill}` plus `scale` yoyo with `repeat:3`), recoil a little with `power2.out`, then pop a speech bubble that offers the fix ("Request approval →"). Always show the way forward, not only the block.

## 9. Scanner that redacts
Absolute-positioned glowing bar moves across a card (`left` tween, `ease:'none'`). Measure each token's left edge before creating tweens, then switch it when the bar passes:
```js
const at = S + (tokLeft - barStart)/(barEnd - barStart)*D;
tl.set(tok+' .orig', {display:'none'}, at);
tl.set(tok+' .red',  {display:'inline-block'}, at);
tl.fromTo(tok+' .red', {scale:1.4}, {scale:1, duration:.25, ease:'back.out(2)'}, at);
```
`display` switches are fine on a seekable timeline when done with `set`.

## 10. Phone tap
Measure the button centre before any tween moves the phone. A translucent circle (`#touch`) moves there, scales to .75 and back (yoyo), the button scales to .94 and back, a ring (`#ripple`) scales 1→3 while fading, then the notification card is swapped for a result card.

## 11. Idle loops
Finite repeats sized to the film length, placed at t=0:
```js
tl.to('#arm', {rotation:-18, svgOrigin:'290 826', duration:2.2, ease:'sine.inOut', yoyo:true, repeat:43}, 0);
tl.fromTo('.led', {opacity:.25}, {opacity:1, duration:.5, stagger:{each:.13, repeat:190, yoyo:true}}, 0);
tl.fromTo('.steam', {y:0, opacity:0}, {y:-40, opacity:.8, duration:1.6, stagger:{each:.5, repeat:14}}, 10);
```

## 12. Colour and state changes on SVG
Tween `attr:{fill, stroke, r}` directly; start fills as transparent colours (`rgba(19,163,174,0)`) rather than `none`, because `none` cannot be interpolated.
