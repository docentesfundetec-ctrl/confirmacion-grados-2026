import {FIELDS,validate} from './domain.js';
export const PROGRAMS=[['AUXILIAR ADMINISTRATIVO','AUXILIAR ADMINISTRATIVO CONTABLE'],['PRIMERA INFANCIA','PEDAGOGÍA'],['SERVICIOS FARMACÉUTICOS','MERCADOTECNIA'],['TRABAJO SOCIAL','DERECHOS HUMANOS'],['VALIDACIÓN DE BACHILLERATO']];
export function blankEnrollment(){return Object.fromEntries(FIELDS.map(k=>[k,k==='titles'?[]:k==='documentType'?'CEDULA':k==='mode'?'san-andres':'']));}
export function checkEnrollment(final,eligible){if(!PROGRAMS.some(p=>JSON.stringify(p)===JSON.stringify(eligible)))return 'Selecciona el programa que estás cursando.';return validate(final,eligible);}
export function makeRecord(final,eligible,{uid,at,reason,requestId='',originalFinal=final}){
  return {document:final.documentNumber,eligible:[...eligible],final:structuredClone(final),original:[{sheet:requestId?'Formulario de inscripción':'Inscripción manual',row:0,timestamp:new Date().toISOString(),group:eligible.join(' / '),raw:Object.fromEntries(FIELDS.map((k,i)=>[String(i+1),Array.isArray(originalFinal[k])?originalFinal[k].join(' / '):originalFinal[k]])),final:structuredClone(originalFinal)}],status:'pending',version:0,reviewRequired:false,flags:[],confirmedAt:null,updatedAt:at,updatedBy:uid,createdAt:at,createdBy:uid,source:requestId?'enrollment':'manual',requestId,creationReason:reason};
}
