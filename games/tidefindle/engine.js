// Adapted from AstR0x/hidden-object-game (362f414efb84). MIT, see LICENSES.txt.
const Core = (()=>{
"use strict";
function art(cvs,ctx,space){
      const inRad=a=>a*Math.PI/180;
      class Picture {
  constructor(src, x, y, w, h) {
    this.picture=src;
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.globalA = 0;
  }

  slowDraw() {
    ctx.globalAlpha = this.globalA;
    if (this.globalA < 1) this.globalA += 0.05;
    if (this.w && this.h) {
      ctx.drawImage(this.picture, this.x, this.y, this.w, this.h);
    } else {
      ctx.drawImage(this.picture, this.x, this.y);
    }
  }

  drawPicture() {
    ctx.globalAlpha = 1;
    if (this.w && this.h) {
      ctx.drawImage(this.picture, this.x, this.y, this.w, this.h);
    } else {
      ctx.drawImage(this.picture, this.x, this.y);
    }
  }
}

class ItemPicture extends Picture {
  constructor(src, x, y, w, h, text, textX, textY, angle = 0) {
    super(src, x, y, w, h, text);
    this.text = text;
    this.textX = textX;
    this.textY = textY;
    this.angle = angle;
    this.globalA = 1;
    this.backlight = false;
    this.animateState = false;
    this.count = 0;
  }

  drawPicture() {
    ctx.drawImage(this.picture, this.x, this.y, this.w, this.h);
  }

  drawAnglePicture() {
    ctx.save();
    ctx.translate(this.x + this.w / 2, this.y + this.h / 2);
    ctx.rotate(inRad(this.angle));
    ctx.drawImage(this.picture, -this.w / 2, -this.h / 2, this.w, this.h);
    ctx.restore();
  }
        checkCoords(event) {
    const rect = cvs.getBoundingClientRect();    // получение
    const px=(event.clientX-rect.left)*space/rect.width;
    const py=(event.clientY-rect.top)*space/rect.height;
    const cx=this.x+this.w/2,cy=this.y+this.h/2;
    const a=inRad(-this.angle);
    const x=cx+(px-cx)*Math.cos(a)-(py-cy)*Math.sin(a);
    const y=cy+(px-cx)*Math.sin(a)+(py-cy)*Math.cos(a);
    {
      return this.x <= x
        && x <= this.x + this.w
        && this.y <= y
        && y <= this.y + this.h;
    }
  }
      }
      return {Picture,ItemPicture};
    }
    function scatter(n,rand){
      const pool=Array.from({length:n*n},(_,i)=>i),unit=540/n;
      const slots=[];
      while(pool.length){
        const i=pool.splice(Math.floor(rand()*pool.length),1)[0];
        slots.push({i,x:30+(i%n+.5+(rand()-.5)*.19)*unit,y:30+(Math.floor(i/n)+.5+(rand()-.5)*.19)*unit,
           angle:Math.round(rand()*70-35),size:unit*(.76+rand()*.15)});
      }
      return slots;
    }
return {art,scatter};
})();
if(typeof module!=="undefined")module.exports=Core;
