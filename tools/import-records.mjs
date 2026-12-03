import fs from 'node:fs/promises';
import {api,encode,project} from './firebase-rest.mjs';
const records=JSON.parse(await fs.readFile('private/records.json','utf8'));
const root=`projects/${project}/databases/(default)/documents`;
// La precondición evita reemplazar una confirmación o una importación anterior.
const writes=records.map(({id,...record})=>({update:{name:`${root}/records/${id}`,fields:Object.fromEntries(Object.entries(record).map(([k,v])=>[k,encode(v)]))},currentDocument:{exists:false}}));
await api(`https://firestore.googleapis.com/v1/${root}:commit`,'POST',{writes});
console.log(`Importados ${records.length} registros privados con originales y elegibilidad.`);
