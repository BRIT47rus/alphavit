// Images are JPEG blobs produced by our own canvas. No user text or file
// paths are interpolated into PDF syntax. One image per A5 page.
export function makeBookPdf(sheets,width,height){
  const parts=[],offsets=[0];
  let length=0;
  function append(piece){
    parts.push(piece);
    length+=typeof piece==='string'?piece.length:piece.size;
  }
  function object(id,...content){
    offsets[id]=length;
    append(id+' 0 obj\n');
    content.forEach(append);
    append('\nendobj\n');
  }
  const media='419.53 595.28';
  const draw='q\n419.53 0 0 595.28 0 0 cm\n/Art Do\nQ\n';
  append('%PDF-1.4\n');
  object(1,'<< /Type /Catalog /Pages 2 0 R >>');
  object(2,'<< /Type /Pages /Count '+sheets.length+' /Kids ['+sheets.map((_,i)=>(4+2*i)+' 0 R').join(' ')+'] >>');
  object(3,'<< /Length '+draw.length+' >>\nstream\n'+draw+'endstream');
  sheets.forEach((image,i)=>{
    const page=4+2*i;
    object(page,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+media+'] /Resources << /XObject << /Art '+(page+1)+' 0 R >> >> /Contents 3 0 R >>');
    object(page+1,'<< /Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /BitsPerComponent 8 /Width '+width+' /Height '+height+
      ' /Filter /DCTDecode /Length '+image.size+' >>\nstream\n',image,'\nendstream');
  });
  const start=length;
  append('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  for(const offset of offsets.slice(1))append(String(offset).padStart(10,'0')+' 00000 n \n');
  append('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'});
}
