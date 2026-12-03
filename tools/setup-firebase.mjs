import {api,project} from './firebase-rest.mjs';
import fs from 'node:fs/promises';
for(const name of ['firestore.googleapis.com','identitytoolkit.googleapis.com','firebaserules.googleapis.com']){
  await api(`https://serviceusage.googleapis.com/v1/projects/${project}/services/${name}:enable`,'POST',{});
  console.log(`API habilitada: ${name}`);
}
const cfg=await api(`https://identitytoolkit.googleapis.com/admin/v2/projects/${project}/config`);
await api(`https://identitytoolkit.googleapis.com/admin/v2/projects/${project}/config?updateMask=signIn.anonymous.enabled,signIn.email,authorizedDomains`,'PATCH',{signIn:{anonymous:{enabled:true},email:{enabled:true,passwordRequired:false}},authorizedDomains:[...new Set([...(cfg.authorizedDomains||[]),'localhost','docentesfundetec-ctrl.github.io'])]});
console.log('Consulta anónima autenticada y dominio de Pages configurados');
const config=await api(`https://firebase.googleapis.com/v1beta1/projects/${project}/webApps/1:253731474103:web:5d9f7f4a5d34d80a66db32/config`);
await fs.writeFile('src/firebase-config.js',`// Configuración pública del SDK; la autorización está en firestore.rules.\nexport default ${JSON.stringify({apiKey:config.apiKey,authDomain:config.authDomain,projectId:config.projectId,appId:config.appId,messagingSenderId:config.messagingSenderId},null,2)};\n`);
console.log('SDK web configurado');
