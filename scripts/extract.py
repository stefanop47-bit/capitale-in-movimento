"""Private loan-only import. Run outside the site. Never publish the output of this script."""
from pathlib import Path
import sys, json, zipfile, re, html, collections, hashlib
import openpyxl
from datetime import date, datetime
from math import fsum
from decimal import Decimal
def holdings(file,active):
    wb=openpyxl.load_workbook(file,read_only=True,data_only=True)
    rr=wb.active.values
    headers=next(rr)
    table={}
    for row in rr:
        if not any(row):continue
        x=dict(zip(headers,row))
        isin=x['ISIN']
        assert isin and x['Valuta']=='EUR' and isin not in table
        def iso(s):return datetime.strptime(s,'%d.%m.%Y').date().isoformat()
        table[isin]=dict(name=x['Società di prestito'],country=x['Paese'],bought=iso(x['Data di acquisto']),reported=x['Importo investito'],pending=x['Pagamenti in sospeso'] or 0,remaining=x.get('Capitale residuo') or 0,finished=iso(x['Finished']) if not active else '',maturity=iso(x['Data di scadenza prevista']),rate=x["Tasso d'interesse"],manual=x["Origine dell'investimento"]=='Manual investment')
    wb.close()
    return table
types=['','Investimento','Operazione sul mercato secondario','Operazione sul mercato secondario - sconto o premio','Secondary market fee','Capitale ricevuto dal riacquisto di prestiti','Interessi ricevuti dal riacquisto di prestiti','Tax withholding','Interessi ricevuti','Capitale ricevuto','Delayed interest income on transit rebuy','Interessi di mora ricevuti','Interessi ricevuti da pagamenti in sospeso','Mintos Custom Loans fee']
def build(active,finished,files):
    a=holdings(active,True);b=holdings(finished,False)
    allisin=a.keys()|b.keys()
    vt=re.compile(rb'<(?:t|v)>([^<]*)<');code=re.compile(rb'ISIN: *([A-Z0-9]{12})\b')
    d=collections.defaultdict(list);seen={};unassigned=[];parties={};raw=0;unknown=collections.Counter();when=''
    for file in files:
        with zipfile.ZipFile(file) as z:
            lines=z.read('xl/worksheets/sheet1.xml').split(b'</row>')[1:-1]
            for row in lines:
                date_,ident,detail,move,bal,ccy,cat=vt.findall(row)
                assert ident and ccy==b'EUR'
                raw+=1
                fingerprint=hashlib.blake2b(b'|'.join([date_,detail,move,cat]),digest_size=16).digest()
                if ident in seen:
                    assert fingerprint==seen[ident]
                    continue
                seen[ident]=fingerprint
                ts=date_.decode()
                if ts>when:when=ts
                name=html.unescape(cat.decode())
                search=code.search(detail)
                isin=search[1].decode() if search else ''
                if isin in allisin:
                    assert name in types and 1<=types.index(name)<=11
                    d[isin].append((ts,types.index(name),float(move)))
                elif name in types[12:] and not isin:
                    unassigned.append((ts,types.index(name),float(move)))
                    matches={r['name'] for r in list(a.values())+list(b.values()) if detail.decode().startswith(r['name']+' ')}
                    if len(matches)==1:parties[ts]=matches.pop()
                elif name in types:unknown[name]+=1
    assert not unknown,unknown
    assert set(d)==allisin
    for rec in d.values():rec.sort(key=lambda t:t[0])
    return dict(parties=parties,a=a,b=b,rows=d,extra=sorted(unassigned),cutoff=when,raw=raw,unique=len(seen),labels=types)
if __name__=='__main__':
    dest,a,b,*files=sys.argv[1:]
    out=build(a,b,files)
    print(out['cutoff'],out['raw'],out['unique'],len(out['rows']),len(out['extra']))
    Path(dest).write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
