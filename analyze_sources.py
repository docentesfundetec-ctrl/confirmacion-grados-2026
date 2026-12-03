from pathlib import Path
import json, collections, datetime
import openpyxl

out = Path('private')
out.mkdir(exist_ok=True)
books = []
for file in Path('.').glob('*.xlsx'):
    wb = openpyxl.load_workbook(file, data_only=True)
    book = {'file':file.name,'sheets':[]}
    for ws in wb:
        rows = [[v.isoformat() if isinstance(v,(datetime.date,datetime.datetime)) else v for v in row] for row in ws.iter_rows(values_only=True)]
        book['sheets'].append({'name':ws.title,'rows':rows})
        print(json.dumps({'file':file.name,'sheet':ws.title,'dimensions':[ws.max_row,ws.max_column],'first_rows':rows[:3]},ensure_ascii=False,default=str))
        for col in range(ws.max_column):
            vals=[r[col] for r in rows[1:] if col<len(r) and r[col] is not None]
            counts=collections.Counter(str(v) for v in vals)
            print(json.dumps({'column':col+1,'label':rows[0][col] if rows else None,'nonempty':len(vals),'unique':len(counts),'categories':counts.most_common() if len(counts)<30 else '(many values, withheld)'},ensure_ascii=False))
    books.append(book)
(out/'source-workbooks.json').write_text(json.dumps(books,ensure_ascii=False,default=str),encoding='utf-8')
