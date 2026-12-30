// The scenery and both puppets stay in the shot for six seconds. One palette
// keeps their colours stable as they move, and makes unchanged pixels cheap.
const WIDTH = 560, HEIGHT = 350, FPS = 10, FRAMES = FPS * 6;
const TRANSPARENT = 255;
const BIN_COUNT = 64**3;
const rgbKey = (r,g,b) => ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
const word = n => [n & 255, n >> 8];

// Weighted median cut on occupied RGB bins. Average the original colours in
// each bin to keep pale paper, white outlines and large flat fills accurate.
function makePalette(pixels) {
  const bins = new Array(BIN_COUNT);
  const used = [];
  for (let i=0; i<pixels.length; i+=4) {
    const r=pixels[i], g=pixels[i+1], b=pixels[i+2];
    const key = rgbKey(r,g,b);
    if (!bins[key]) {
      bins[key] = [0,0,0,0];
      used.push(bins[key]);
    }
    const bin = bins[key];
    bin[0]+=r; bin[1]+=g; bin[2]+=b; bin[3]++;
  }
  for (const bin of used) {
    for (let c=0; c<3; c++) bin[c] /= bin[3];
    bin[3] **= 0.9; // slightly favour small details over large colour fields
  }
  function box(colours) {
    const mean = [0,0,0], error = [0,0,0];
    let weight = 0;
    for (const v of colours) {
      weight += v[3];
      for (let c=0; c<3; c++) mean[c] += v[c]*v[3];
    }
    for (let c=0; c<3; c++) mean[c] /= weight;
    for (const v of colours) {
      for (let c=0; c<3; c++) error[c] += (v[c]-mean[c])**2 * v[3];
    }
    const score = colours.length === 1 ? 0 : Math.max(...error);
    return {colours, mean, weight, score, axis:error.indexOf(score)};
  }
  const boxes = [box(used)];
  while (boxes.length < 240) {
    let pick = 0;
    for (let i=1; i<boxes.length; i++) if (boxes[i].score > boxes[pick].score) pick = i;
    const {colours, axis, weight, score} = boxes[pick];
    if (!score) break;
    colours.sort((a,b) => a[axis]-b[axis]);
    let cut = 0, left = 0;
    while (left < weight/2 && cut < colours.length-1) left += colours[cut++][3];
    boxes[pick] = box(colours.slice(0,cut));
    boxes.push(box(colours.slice(cut)));
  }

  const table = new Uint8Array(256*3);
  const cache = new Int16Array(BIN_COUNT).fill(-1);
  let count = boxes.length;
  boxes.forEach(({mean},i)=>table.set(mean.map(Math.round), i*3));
  function index(r,g,b) {
    const key = rgbKey(r,g,b);
    if (cache[key] !== -1) return cache[key];
    const colour = bins[key];
    if (colour) { r=colour[0]; g=colour[1]; b=colour[2]; }
    let distance = Infinity, best = 0;
    for (let i=0; i<count; i++) {
      const d = (table[3*i]-r)**2 + (table[3*i+1]-g)**2 + (table[3*i+2]-b)**2;
      if (d < distance) { distance = d; best = i; }
    }
    // Reserve room for surprises such as a late burst of confetti.
    if (!colour && distance > 3000 && count < TRANSPARENT) {
      best = count++;
      table.set([r,g,b],best*3);
    }
    return cache[key] = best;
  }
  return {table,index};
}

// GIF LZW. Prefix codes occupy 12 bits and the next colour occupies 8.
// The work buffers are reused for every frame, including dictionary clears.
function encoder() {
  const codes = new Uint16Array(4096*256);
  const keys = new Uint32Array(4096);
  const bytes = new Uint8Array(WIDTH*HEIGHT*2);
  return function encode(indices,x,y,w,h) {
    const clear = 256, end = 257;
    let bits = 9, next = 258, pending = 0, shift = 0, size = 0;
    function write(code) {
      pending |= code << shift;
      shift += bits;
      while (shift >= 8) {
        bytes[size++] = pending & 255;
        pending >>>= 8;
        shift -= 8;
      }
    }
    // At most 3838 keys of the million possible prefix pairs are in use.
    function reset() {
      for (let i=258; i<next; i++) codes[keys[i]] = 0;
      bits = 9;
      next = 258;
    }
    write(clear);
    let prefix = -1;
    for (let row=y; row<y+h; row++) {
      const start = row*WIDTH+x;
      for (let i=start; i<start+w; i++) {
        const value = indices[i];
        if (prefix < 0) { prefix = value; continue; }
        const key = (prefix << 8) | value;
        if (codes[key]) {
          prefix = codes[key];
          continue;
        }
        write(prefix);
        // The decoder creates this entry one code later.
        if (next === (1 << bits) && bits < 12) bits++;
        if (next < 4096) {
          keys[next] = key;
          codes[key] = next++;
        } else {
          write(clear);
          reset();
        }
        prefix = value;
      }
    }
    write(prefix);
    if (next === (1 << bits) && bits < 12) bits++;
    write(end);
    reset();
    if (shift) bytes[size++] = pending;
    const blocks = new Uint8Array(size+Math.ceil(size/255)+1);
    let out = 0;
    for (let i=0; i<size; i+=255) {
      const length = Math.min(255,size-i);
      blocks[out++] = length;
      blocks.set(bytes.subarray(i,i+length),out);
      out += length;
    }
    return blocks;
  };
}

export async function movieGif(drawFrame,{onProgress,signal}={}) {
  function check() {
    if (signal?.aborted) throw signal.reason ?? new DOMException('Aborted','AbortError');
  }
  check();
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d',{alpha:false,willReadFrequently:true});
  if (!ctx) throw Error('Canvas unavailable');
  const previous = new Uint8Array(WIDTH*HEIGHT).fill(TRANSPARENT);
  const delta = new Uint8Array(WIDTH*HEIGHT);
  const encode = encoder(), frames = [];
  let palette;
  try {
    onProgress?.(0);
    for (let f=0; f<FRAMES; f++) {
      check();
      // Let the browser paint the progress bar and deliver cancel clicks.
      await new Promise(resolve=>setTimeout(resolve,0));
      check();
      ctx.save();
      try {
        ctx.setTransform(WIDTH/960,0,0,HEIGHT/600,0,0);
        drawFrame(ctx,f/FPS);
      } finally { ctx.restore(); }
      check();
      const {data} = ctx.getImageData(0,0,WIDTH,HEIGHT);
      if (!palette) {
        await new Promise(resolve=>setTimeout(resolve,0));
        check();
        palette = makePalette(data);
      }
      let left = WIDTH, right = -1, top = HEIGHT, bottom = -1;
      for (let y=0, p=0; y<HEIGHT; y++) {
        for (let x=0; x<WIDTH; x++,p++) {
          const index = palette.index(data[p*4],data[p*4+1],data[p*4+2]);
          if (previous[p] === index) { delta[p] = TRANSPARENT; continue; }
          previous[p] = delta[p] = index;
          left = Math.min(left,x); right = Math.max(right,x);
          top = Math.min(top,y); bottom = y;
        }
      }
      // A completely still frame is one transparent pixel of the same duration.
      if (right < 0) left = right = top = bottom = 0;
      const w = right-left+1, h = bottom-top+1;
      frames.push(new Uint8Array([
        0x21,0xf9,4,5,...word(100/FPS),TRANSPARENT,0, // keep previous canvas
        0x2c,...word(left),...word(top),...word(w),...word(h),0,8,
      ]),encode(delta,left,top,w,h));
      onProgress?.((f+1)/FRAMES);
    }
    check();
    return new Blob([
      'GIF89a',new Uint8Array([...word(WIDTH),...word(HEIGHT),0xf7,0,0]),palette.table,
      new Uint8Array([0x21,0xff,11]),'NETSCAPE2.0',new Uint8Array([3,1,0,0,0]),
      ...frames,new Uint8Array([0x3b]),
    ],{type:'image/gif'});
  } finally {
    canvas.width = canvas.height = 0;
  }
}
