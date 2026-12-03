import {api,project,encode} from './firebase-rest.mjs';
import {fixture} from '../tests/fixtures.mjs';
import {recordKey} from '../src/domain.js';
const id=await recordKey('999990001','3000000000');
const root=`projects/${project}/databases/(default)/documents`;
if(process.argv.includes('--remove')){
  const audit=await api(`https://firestore.googleapis.com/v1/${root}/records/${id}/audit`);
  for(const ev of audit.documents||[])await api(`https://firestore.googleapis.com/v1/${ev.name}`,'DELETE');
  await api(`https://firestore.googleapis.com/v1/${root}/records/${id}`,'DELETE');
  console.log('Registro sintético y auditoría de prueba retirados.');
}else{
  await api(`https://firestore.googleapis.com/v1/${root}:commit`,'POST',{writes:[{update:{name:`${root}/records/${id}`,fields:Object.fromEntries(Object.entries(fixture()).map(([k,v])=>[k,encode(v)]))},currentDocument:{exists:false}}]});
  console.log('Registro sintético creado para prueba de extremo a extremo.');
}
