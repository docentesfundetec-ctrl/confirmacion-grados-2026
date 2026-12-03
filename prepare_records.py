"""Lectura tipada de fuentes. Los resultados privados nunca se publican."""
import openpyxl, json, re, secrets, hashlib
from pathlib import Path
from collections import defaultdict, Counter

def text(x):
    if x is None: return ''
    if isinstance(x,(int,float)): return str(int(x))
    return str(x).strip()
def digits(x): return re.sub(r'\D','',text(x))
groups = {
 'administracion':['AUXILIAR ADMINISTRATIVO','AUXILIAR ADMINISTRATIVO CONTABLE'],
 'infancia':['PRIMERA INFANCIA','PEDAGOGÍA'],
 'farmacia':['SERVICIOS FARMACÉUTICOS','MERCADOTECNIA'],
 'social':['TRABAJO SOCIAL','DERECHOS HUMANOS'],
 'bachillerato':['VALIDACIÓN DE BACHILLERATO']
}
def group(s):
    s=text(s).upper()
    if 'ADMINISTRATIVO' in s:return 'administracion'
    if 'INFANCIA' in s or 'PEDAG' in s:return 'infancia'
    if 'FARMACEUT' in s or 'MERCADO' in s:return 'farmacia'
    if 'SOCIAL' in s or 'HUMANOS' in s:return 'social'
    if 'BACHILLERATO' in s:return 'bachillerato'
    raise ValueError('Programa desconocido')
wb=openpyxl.load_workbook('GRADOS CONFIRMACION.xlsx',data_only=True)
byid=defaultdict(list)
for ws in wb:
    virtual='VITUAL' in ws.title
    cartagena='CARTAGENA' in ws.title
    for rownum,row in enumerate(ws.iter_rows(min_row=2,values_only=True),2):
        if not row[3]:continue
        doc=digits(row[3]); course=11 if virtual else 7 if cartagena else 5
        gid=group(row[course]); mode=('office' if 'OFICINA' in text(row[10]) else 'delivery') if virtual else 'cartagena' if cartagena else 'san-andres'
        chosen=text(row[course+2]).upper(); qty=text(row[course+1])
        eligible=groups[gid]
        if len(eligible)==1:titles=eligible[:]
        elif qty=='2':titles=eligible[:]
        elif chosen in ['SERVICIOS FARMACEUTICOS','PRIMERA INFANCIA','TRABAJO SOCIAL','AUXULIAR ADMINISTRATIVO']:titles=[eligible[0]]
        elif chosen in ['PEDAGOGIA','AUXILIAR ADMINISTRATIVO CONTABLE']:titles=[eligible[1]]
        else:titles=[]
        final={'documentNumber':doc,'name':text(row[1]),'documentType':text(row[2]),'phone':digits(row[4]),'titles':titles,'mode':mode,'department':text(row[5]) if virtual else '', 'city':text(row[6]) if virtual else '', 'neighborhood':text(row[7]) if virtual else '', 'address':text(row[8]) if virtual else '', 'reference':text(row[9]) if virtual else '', 'recipient':text(row[1]) if virtual else '', 'recipientPhone':digits(row[4]) if virtual else '', 'office':'', 'lodging':text(row[6]) if cartagena else ''}
        byid[doc].append({'sheet':ws.title.strip(),'row':rownum,'timestamp':row[0].isoformat() if hasattr(row[0],'isoformat') else text(row[0]),'raw':{str(i+1):text(v) for i,v in enumerate(row)},'group':gid,'final':final})
records=[]; codes=[]; counts=Counter()
for doc,sources in byid.items():
    sources.sort(key=lambda x:x['timestamp']); latest=sources[-1]
    code=latest['final']['phone']; rid=hashlib.sha256((doc+':'+code).encode()).hexdigest()
    flags=[]
    if len({s['group'] for s in sources})>1:flags.append('Programa distinto entre inscripciones: requiere revisión administrativa')
    if latest['final']['documentType'] not in ['CEDULA','TARJETA DE IDENTIDAD','PPT']:flags.append('Tipo de documento inválido en fuente')
    counts[latest['final']['mode']]+=1
    records.append({'id':rid,'document':doc,'original':sources,'eligible':groups[latest['group']],'final':latest['final'],'status':'pending','version':0,'reviewRequired':bool(flags),'flags':flags,'confirmedAt':None,'updatedAt':None,'updatedBy':None})
    codes.append({'document':doc,'name':latest['final']['name'],'phone':latest['final']['phone'],'code':code,'id':rid})
Path('private').mkdir(exist_ok=True)
Path('private/records.json').write_text(json.dumps(records,ensure_ascii=False),encoding='utf-8')
Path('private/access-codes.json').write_text(json.dumps(codes,ensure_ascii=False),encoding='utf-8')
print(json.dumps({'sourceRows':sum(len(s) for s in byid.values()),'uniqueStudents':len(records),'duplicateStudents':sum(len(s)>1 for s in byid.values()),'adminReview':sum(r['reviewRequired'] for r in records),'ambiguousTitleSelection':sum(not r['final']['titles'] for r in records),'modalities':counts},ensure_ascii=False))
