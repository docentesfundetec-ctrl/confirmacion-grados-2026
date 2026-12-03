import {doc,getDoc,getDocs,collection,setDoc,runTransaction,serverTimestamp} from 'firebase/firestore';
import {signInAnonymously} from 'firebase/auth';
import {auth,db,isAdmin,listRecords} from './backend.js';
import {recordKey} from './domain.js';
import {checkEnrollment,makeRecord} from './enrollment-domain.js';
export async function submitEnrollment(final,eligible){
  const error=checkEnrollment(final,eligible);if(error)throw new Error(error);
  if(!auth.currentUser)await signInAnonymously(auth);
  await setDoc(doc(db,'enrollments',auth.currentUser.uid),{final,eligible,status:'pending',submittedAt:serverTimestamp(),submittedBy:auth.currentUser.uid,consent:true});
}
export async function listEnrollments(){if(!isAdmin())throw new Error('Acceso administrativo requerido.');return (await getDocs(collection(db,'enrollments'))).docs.map(d=>({id:d.id,...d.data()}));}
export async function addStudent(final,eligible,reason,request=null){
  if(!isAdmin())throw new Error('Acceso administrativo requerido.');
  const error=checkEnrollment(final,eligible);if(error)throw new Error(error);
  if(reason.trim().length<5)throw new Error('Escribe el motivo del registro (mínimo 5 caracteres).');
  const existing=await listRecords();
  if(existing.some(r=>r.document===final.documentNumber||r.final.documentNumber===final.documentNumber))throw new Error('Este documento ya está en el listado. Busca y edita el registro existente.');
  const id=await recordKey(final.documentNumber,final.phone), ref=doc(db,'records',id),guard=doc(db,'documentIndex',final.documentNumber);
  await runTransaction(db,async tx=>{
    const current=await tx.get(ref), index=await tx.get(guard);
    const requestRef=request?doc(db,'enrollments',request.id):null;
    const requestSnap=requestRef?await tx.get(requestRef):null;
    if(current.exists()||index.exists())throw new Error('El estudiante ya está registrado. No se sobrescribió su información.');
    if(requestSnap&&(!requestSnap.exists()||requestSnap.data().status!=='pending'))throw new Error('Esta solicitud ya fue atendida. Actualiza el panel.');
    const original=requestSnap?.data().final||final;
    const data=makeRecord(final,eligible,{uid:auth.currentUser.uid,at:serverTimestamp(),reason:reason.trim(),requestId:request?.id||'',originalFinal:original});
    tx.set(ref,data);
    tx.set(guard,{recordId:id,createdAt:serverTimestamp()});
    tx.set(doc(ref,'audit','0'),{version:0,at:serverTimestamp(),actor:auth.currentUser.uid,role:'admin',reason:reason.trim(),before:null,after:final,consent:false});
    if(requestRef)tx.update(requestRef,{status:'accepted',recordId:id,reviewedAt:serverTimestamp(),reviewedBy:auth.currentUser.uid,reason:reason.trim()});
  });return id;
}
export async function closeEnrollment(request,reason){
  if(!isAdmin()||reason.trim().length<5)throw new Error('Escribe un motivo de al menos 5 caracteres.');
  await runTransaction(db,async tx=>{const ref=doc(db,'enrollments',request.id),snap=await tx.get(ref);if(!snap.exists()||snap.data().status!=='pending')throw new Error('La solicitud ya fue atendida.');tx.update(ref,{status:'closed',recordId:'',reviewedAt:serverTimestamp(),reviewedBy:auth.currentUser.uid,reason:reason.trim()});});
}
