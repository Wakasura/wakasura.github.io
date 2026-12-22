/* Décompression MXL et normalisation MusicXML communes. */
async function bufToXml(name, buf){
  if(!/\.mxl$/i.test(name)) return new TextDecoder().decode(buf);
  const zip = await JSZip.loadAsync(buf); let path = null; const c = zip.file('META-INF/container.xml');
  if(c){ const d = new DOMParser().parseFromString(await c.async('string'),'text/xml'); path = d.querySelector('rootfile')?.getAttribute('full-path'); }
  if(!path) path = Object.keys(zip.files).find(n=>/\.(xml|musicxml)$/i.test(n) && !n.startsWith('META-INF'));
  if(!path) throw new Error('aucun MusicXML dans le .mxl');
  return zip.file(path).async('string');
}
function toPartwise(doc){                                   // score-timewise -> score-partwise
  const tw = doc.querySelector('score-timewise'); if(!tw) return doc;
  const out = new DOMParser().parseFromString('<score-partwise/>','text/xml'), root = out.documentElement, parts = {};
  [...tw.children].filter(e=>e.tagName!=='measure').forEach(e=>root.appendChild(out.importNode(e,true)));
  tw.querySelectorAll(':scope > measure').forEach(m=>m.querySelectorAll(':scope > part').forEach(p=>{
    const id = p.getAttribute('id'); let P = parts[id];
    if(!P){ P = parts[id] = out.createElement('part'); P.setAttribute('id',id); root.appendChild(P); }
    const me = out.createElement('measure'); [...m.attributes].forEach(a=>me.setAttribute(a.name,a.value));
    [...p.childNodes].forEach(c=>me.appendChild(out.importNode(c,true))); P.appendChild(me);
  }));
  return out;
}
