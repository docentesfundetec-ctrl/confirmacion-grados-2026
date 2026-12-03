export const MODES = {
  'san-andres': {name:'Presencial · San Andrés', detail:'7 de diciembre de 2026 · 3:00 p. m.'},
  cartagena: {name:'Presencial · Cartagena', detail:'14 de diciembre de 2026 · 10:00 a. m. · Facultad de Medicina'},
  delivery: {name:'Virtual · Envío contraentrega', detail:'Despachos del 15 de diciembre de 2026 al 10 de enero de 2027. El costo del envío se paga al recibir.'},
  office: {name:'Virtual · Retiro en Interrapidísimo', detail:'Despachos del 15 de diciembre de 2026 al 10 de enero de 2027. Indica la oficina de destino.'}
};
export const FIELDS = ['name','documentType','documentNumber','phone','titles','mode','department','city','neighborhood','address','reference','recipient','recipientPhone','office','lodging'];
export function digits(s){return String(s??'').replace(/\D/g,'');}
export async function recordKey(document,phone){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(`${digits(document)}:${digits(phone)}`));
  return [...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
export function validate(f,eligible){
  if(!f.name?.trim()||f.name.trim().length<5)return 'Escribe los nombres y apellidos completos.';
  if(!['CEDULA','TARJETA DE IDENTIDAD','PPT'].includes(f.documentType))return 'Selecciona un tipo de documento válido.';
  if(!/^[0-9]{5,15}$/.test(f.documentNumber))return 'El número de documento debe tener entre 5 y 15 dígitos.';
  if(!/^\d{10}$/.test(f.phone))return 'El teléfono debe tener 10 dígitos.';
  if(!Array.isArray(f.titles)||!f.titles.length||f.titles.length>2||new Set(f.titles).size!==f.titles.length||f.titles.some(t=>!eligible.includes(t)))return 'Selecciona una o dos carreras de tu programa.';
  if(!MODES[f.mode])return 'Selecciona una modalidad de grado.';
  if(['delivery','office'].includes(f.mode)){
    for(const k of ['department','city','recipient','recipientPhone'])if(!f[k]?.trim())return 'Completa los datos de entrega.';
    if(!/^\d{10}$/.test(f.recipientPhone))return 'El teléfono de quien recibe debe tener 10 dígitos.';
    if(f.mode==='delivery'&&['neighborhood','address','reference'].some(k=>!f[k]?.trim()))return 'Completa barrio, dirección y referencia de entrega.';
    if(f.mode==='office'&&!f.office?.trim())return 'Indica el nombre y la dirección de la oficina de Interrapidísimo.';
  }
  return '';
}
export const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
