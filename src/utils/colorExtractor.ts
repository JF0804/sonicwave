export const extractDominantColor = (src: string, cb: (color: string) => void) => {
  const img = new Image();
  img.crossOrigin = 'Anonymous';
  img.onload = () => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = 64; canvas.height = 64;
    ctx.drawImage(img, 0, 0, 64, 64);
    try {
      const data = ctx.getImageData(0,0,64,64).data;
      let r=0,g=0,b=0;
      for (let i=0; i<data.length; i+=4) { r+=data[i]; g+=data[i+1]; b+=data[i+2]; }
      const p = data.length/4;
      cb(`rgb(${~~(r/p)}, ${~~(g/p)}, ${~~(b/p)})`);
    } catch { cb(''); }
  };
  img.src = src;
};
