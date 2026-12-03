import {initializeApp} from 'firebase/app';
import {getAuth,signInAnonymously,setPersistence,browserSessionPersistence,signOut,sendSignInLinkToEmail,isSignInWithEmailLink,signInWithEmailLink} from 'firebase/auth';
import {getFirestore,doc,getDoc,getDocs,collection,runTransaction,serverTimestamp,query,orderBy} from 'firebase/firestore';
import config from './firebase-config.js';
import {recordKey,validate} from './domain.js';
const app=initializeApp(config);
export const auth=getAuth(app), db=getFirestore(app);
export const ADMIN_EMAIL='docentesfundetec@gmail.com';
export async function ready(){await auth.authStateReady();await setPersistence(auth,browserSessionPersistence);}
export const isAdmin=()=>auth.currentUser?.email===ADMIN_EMAIL&&auth.currentUser?.emailVerified;
export async function lookup(document,phone){
  if(!auth.currentUser)await signInAnonymously(auth);
  const id=await recordKey(document,phone), snap=await getDoc(doc(db,'records',id));
  if(!snap.exists())throw new Error('No pudimos verificar los datos. Revisa tu documento y el teléfono que registraste. Si no coinciden, comunícate con la administración.');
  return {id,...snap.data()};
}
export async function save(record,final,{admin=false,reason='',eligible=record.eligible,reviewRequired=record.reviewRequired}={}){
  const error=validate(final,eligible);if(error)throw new Error(error);
  if(admin&&reason.trim().length<5)throw new Error('Explica el motivo de la corrección (mínimo 5 caracteres).');
  const ref=doc(db,'records',record.id);
  return runTransaction(db,async tx=>{
    const snap=await tx.get(ref);if(!snap.exists())throw new Error('El registro ya no está disponible.');
    const current=snap.data();
    if(current.version!==record.version)throw new Error('El registro cambió mientras lo revisabas. Vuelve a consultarlo antes de guardar.');
    if(!admin&&current.status==='confirmed')throw new Error('Este registro ya fue confirmado. Solicita las correcciones a la administración.');
    if(!admin&&current.reviewRequired)throw new Error('La administración debe revisar una inconsistencia antes de tu confirmación.');
    const changedDocument=admin&&final.documentNumber!==current.final.documentNumber;
    const guard=changedDocument?doc(db,'documentIndex',final.documentNumber):null;
    const guardSnap=guard?await tx.get(guard):null;
    if(guardSnap?.exists()&&guardSnap.data().recordId!==record.id)throw new Error('Ese número de documento pertenece a otro registro.');
    const version=current.version+1;
    const changes={final,version,updatedAt:serverTimestamp(),updatedBy:auth.currentUser.uid,...(admin?{eligible,reviewRequired}:{status:'confirmed',confirmedAt:serverTimestamp()})};
    tx.update(ref,changes);
    if(guard&&!guardSnap.exists())tx.set(guard,{recordId:record.id,createdAt:serverTimestamp()});
    tx.set(doc(ref,'audit',String(version)),{version,at:serverTimestamp(),actor:auth.currentUser.uid,role:admin?'admin':'student',reason:admin?reason.trim():'Confirmación del estudiante',before:current.final,after:final,consent:!admin});
  });
}
export async function listRecords(){if(!isAdmin())throw new Error('Acceso administrativo requerido.');return (await getDocs(collection(db,'records'))).docs.map(s=>({id:s.id,...s.data()}));}
export async function history(id){return (await getDocs(query(collection(db,'records',id,'audit'),orderBy('version','desc')))).docs.map(s=>s.data());}
export async function sendAdminLink(email){
  if(email.trim().toLowerCase()!==ADMIN_EMAIL)throw new Error('Usa el correo de administración autorizado.');
  await sendSignInLinkToEmail(auth,ADMIN_EMAIL,{url:location.origin+location.pathname+'#admin',handleCodeInApp:true});
  sessionStorage.setItem('adminEmailForSignIn',ADMIN_EMAIL);
}
export const pendingEmailLink=()=>isSignInWithEmailLink(auth,location.href);
export async function completeAdminLink(email){
  await signInWithEmailLink(auth,email,location.href);
  if(!isAdmin()){await signOut(auth);throw new Error('Este correo no tiene acceso de administración.');}
  sessionStorage.removeItem('adminEmailForSignIn');
  window.history.replaceState({},'',location.pathname+'#admin');
}
export async function logout(){await signOut(auth);}
