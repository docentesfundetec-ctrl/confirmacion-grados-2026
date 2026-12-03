import fs from 'node:fs/promises';
import {api,project,encode} from './firebase-rest.mjs';
const records=JSON.parse(await fs.readFile('private/records.json','utf8'));
const root=`projects/${project}/databases/(default)/documents`;
const fix=s=>s==='MERCADEOTECNIA'?'MERCADOTECNIA':s;
// Ajustes de preparación previos a la apertura. Nunca sustituye confirmaciones.
const writes=records.map(r=>{r.final.documentNumber=r.document;r.final.titles=r.final.titles.map(fix);r.eligible=r.eligible.map(fix);return {update:{name:`${root}/records/${r.id}`,fields:{final:encode(r.final),eligible:encode(r.eligible)}},updateMask:{fieldPaths:['final','eligible']},currentDocument:{exists:true}};});
await api(`https://firestore.googleapis.com/v1/${root}:commit`,'POST',{writes});
await fs.writeFile('private/records.json',JSON.stringify(records));
console.log(`Preparación final de ${records.length} registros antes de publicación.`);
