#!/usr/bin/env python3
"""Read private Mintos XLSX exports. Emit only aggregated data; never publish source files."""
import argparse, datetime as dt, json, math, re, statistics, zipfile
from collections import defaultdict, Counter
from pathlib import Path
from xml.etree import ElementTree as ET
NS='{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'

def rows(path):
    with zipfile.ZipFile(path) as z:
        strings=[]
        if 'xl/sharedStrings.xml' in z.namelist():
            with z.open('xl/sharedStrings.xml') as f:
                for _,e in ET.iterparse(f,events=('end',)):
                    if e.tag==NS+'si':
                        strings.append(''.join(t.text or '' for t in e.iter(NS+'t')));e.clear()
        with z.open('xl/worksheets/sheet1.xml') as f:
            header=None
            for _,e in ET.iterparse(f,events=('end',)):
                if e.tag!=NS+'row':continue
                row={}
                for c in e.findall(NS+'c'):
                    col=re.match(r'[A-Z]+',c.get('r','')).group();v=c.find(NS+'v');value=v.text if v is not None else ''
                    if c.get('t')=='s':value=strings[int(value)]
                    elif c.get('t')=='inlineStr':value=''.join(t.text or '' for t in c.iter(NS+'t'))
                    row[col]=value
                if header is None:header={k:v.strip().rstrip(':') for k,v in row.items()}
                elif any(row.values()):yield {name:row.get(col,'') for col,name in header.items()}
                e.clear()

def number(v):
    n=float(v)
    if not math.isfinite(n):raise ValueError('Non-finite number')
    return n

def pos_date(v):return dt.datetime.strptime(v,'%d.%m.%Y').date()
def require(row,names):
    if not set(names)<=row.keys():raise ValueError('Unexpected export columns: '+', '.join(sorted(set(names)-row.keys())))

def positions(active,finished,as_of):
    exposure=defaultdict(float);countries=set();vol=defaultdict(float);counts=Counter();manual=0;pending=[0.,0.];sizes=[];held=[]
    for i,path in enumerate((active,finished)):
        count=0
        for row in rows(path):
            require(row,['Valuta','Importo investito','Data di acquisto','Società di prestito','Paese',"Origine dell'investimento",'Pagamenti in sospeso']+(['Capitale residuo'] if i==0 else ['Finished']))
            if row['Valuta']!='EUR':raise ValueError('Non-EUR positions: conversion must be separately verified')
            start=pos_date(row['Data di acquisto']);amount=number(row['Importo investito']);vol[start.year]+=amount;counts[start.year]+=1;count+=1
            if start>as_of:raise ValueError('Position after snapshot date')
            manual+=row["Origine dell'investimento"]=='Manual investment';pending[i]+=number(row['Pagamenti in sospeso'] or 0)
            if i==0:
                exposure[row['Società di prestito']]+=number(row['Capitale residuo']);countries.add(row['Paese'])
            else:
                end=pos_date(row['Finished']);days=(end-start).days
                if days<0 or end>as_of:raise ValueError('Inconsistent closing date')
                held.append(days)
        sizes.append(count)
    total=sum(sizes)
    return dict(positions=total,volume=sum(vol.values()),manual=manual/total*100,annualVolume=sorted(vol.items()),annualPositions=sorted(counts.items()),positionDetails=dict(open=sizes[0],closed=sizes[1],openPending=pending[0],closedPending=pending[1],medianClosedDays=statistics.median(held),sourceDate=as_of.isoformat()),loanExposure=dict(date=as_of.isoformat(),companies=[dict(name=k,capital=v) for k,v in sorted(exposure.items(),key=lambda x:-x[1])],total=sum(exposure.values()),countries=len(countries)))

INTEREST={'Interessi ricevuti','Interessi di mora ricevuti','Interessi ricevuti dal riacquisto di prestiti','Delayed interest income on transit rebuy','Interessi ricevuti da pagamenti in sospeso','Interest received - Mintos Smart Cash','Reddito da interessi obbligazionari','Real estate interest income'}
PREMIUM={'Operazione sul mercato secondario - sconto o premio','Sconto/sovrapprezzo delle obbligazioni sul mercato secondario','Real estate secondary market discount/premium'}
FEES={'Secondary market fee','Commissione sul mercato secondario delle obbligazioni','Mintos Custom Loans fee','Mintos Smart Cash fee','Real estate secondary market fee'}
TAX={'Tax withholding',"Ritenuta d'acconto sulle obbligazioni",'Real estate tax withholding'}
DEPOSITS={'Depositi','Deposito con carta, dopo commissione'}
WITHDRAWALS={'Prelievo'}
ALIASES={'Deposito con carta %REFERENCE%, dopo commissione in %FEE_ABBREVIATION% %FEE_AMOUNT%':'Deposito con carta, dopo commissione'}
OTHER={'Capitale ricevuto','Capitale ricevuto dal riacquisto di prestiti','Incoming Mintos Smart Cash payment','Investimento',"L'acquirente delle obbligazioni paga al venditore la quota",'Operazione sul mercato secondario','Outgoing Crypto payment','Outgoing Mintos Smart Cash payment','Pagamento ETF in uscita','Pagamento azionario in uscita','Pagamento di investimento in arrivo','Real estate buyer pays to seller for share',"Rimborso del capitale dell'investimento obbligazionario",'Trasferimento a investimenti in obbligazioni','Trasferimento da investimenti in obbligazioni'}
def category(value):
    value=ALIASES.get(value,value)
    if value not in INTEREST|PREMIUM|FEES|TAX|DEPOSITS|WITHDRAWALS|OTHER:raise ValueError('Unclassified transaction category; manual review required: '+value)
    return value

def xirr(flows,value,as_of):
    f=[(dt.date.fromisoformat(d),-v) for d,k,v in flows]+[(as_of,value)]
    first=min(d for d,_ in f)
    def npv(r):return sum(v/(1+r)**((d-first).days/365) for d,v in f)
    lo,hi=-.9999,1.
    while npv(lo)*npv(hi)>0 and hi<1e6:hi=2*hi+1
    if npv(lo)*npv(hi)>0:raise ValueError('XIRR root not bracketed')
    for _ in range(120):
        mid=(lo+hi)/2
        if npv(lo)*npv(mid)>0:lo=mid
        else:hi=mid
    return (lo+hi)/2

def ledger(files,value,as_of,filtered=()):
    seen={};raw=dupes=excluded=used=0;latest=None
    filtered=set(filtered)
    for path in sorted(set(files)-filtered,key=lambda p:-p.stat().st_size):
        count=overlap=balance_conflicts=0;new=[];last=None
        for row in rows(path):
            require(row,['Data','ID transazione','Movimenti','Saldo','Currency','Modalità di pagamento'])
            if row['Currency']!='EUR':raise ValueError('Non-EUR ledger: conversion must be verified')
            ident=row['ID transazione'];date=row['Data'];cat=category(row['Modalità di pagamento']);amt=number(row['Movimenti']);balance=number(row['Saldo']);rec=(date,cat,amt,balance)
            if not ident or not re.fullmatch(r'\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}',date):raise ValueError('Missing transaction identity/date')
            if dt.date.fromisoformat(date[:10])>as_of:raise ValueError('Statement newer than snapshot')
            count+=1;last=rec
            if ident in seen:
                old=seen[ident];overlap+=1
                if old[:2]!=rec[:2] or abs(old[2]-amt)>1e-8:raise ValueError('Conflicting date, category or amount for overlapping transaction')
                if abs(old[3]-balance)>1e-5:balance_conflicts+=1
            else:
                seen[ident]=rec;new.append(ident)
        if balance_conflicts:
            if new:raise ValueError(f'Partial overlap with conflicting balances: {path.name}, rows={count}, new={len(new)}, conflicts={balance_conflicts}')
            excluded+=count;continue
        raw+=count;dupes+=overlap;used+=1
        if last and (latest is None or last[0]>latest[0]):latest=last
    for path in filtered:
        for row in rows(path):
            ident=row['ID transazione'];old=seen.get(ident)
            if old is None or old[:2]!=(row['Data'],category(row['Modalità di pagamento'])) or abs(old[2]-number(row['Movimenti']))>1e-8 or row['Currency']!='EUR':
                raise ValueError('Filtered statement contains a transaction not verified in the full statements')
            excluded+=1
    if raw-dupes!=len(seen):raise ValueError('Deduplication does not balance')
    cash=math.fsum(r[2] for r in seen.values())
    if not latest or abs(cash-latest[3])>=.005:raise ValueError('Ledger sum differs from final cash; check coverage or filtering')
    annual=Counter();aggregate=defaultdict(lambda:[0.,0]);daily=defaultdict(lambda:dict(interest=0.,premiums=0.,fees=0.,withholding=0.,movements=0));flows=[]
    for date,cat,amt,balance in seen.values():
        day=date[:10];year=day[:4];annual[year]+=1;group=aggregate[year,cat];group[0]+=amt;group[1]+=1;d=daily[day];d['movements']+=1
        for cats,k in ((INTEREST,'interest'),(PREMIUM,'premiums'),(FEES,'fees'),(TAX,'withholding')):
            if cat in cats:d[k]+=amt;break
        if cat in DEPOSITS|WITHDRAWALS:flows.append((day,cat,amt))
    for d in daily.values():d['net']=sum(d[k] for k in ('interest','premiums','fees','withholding'))
    last_complete=as_of-dt.timedelta(days=1)
    if latest[0][:10]<as_of.isoformat():raise ValueError('Ledger does not cover snapshot day; cannot assume preceding day complete')
    periods=[];first=dt.date.fromisoformat(min(daily))
    for label,start in [('Ultima giornata',last_complete),('Ultimi 7 giorni',last_complete-dt.timedelta(days=6)),('Ultimi 30 giorni',last_complete-dt.timedelta(days=29)),('Anno in corso',dt.date(last_complete.year,1,1)),('Dall’inizio',first)]:
        start=max(start,first);days=(last_complete-start).days+1;net=sum(x['net'] for day,x in daily.items() if start.isoformat()<=day<=last_complete.isoformat());periods.append(dict(label=label,start=start.isoformat(),end=last_complete.isoformat(),days=days,net=net))
    flows.sort();deposits=math.fsum(v for _,k,v in flows if k in DEPOSITS);withdrawals=-math.fsum(v for _,k,v in flows if k in WITHDRAWALS)
    return dict(movements=dict(date=as_of.isoformat(),raw=raw,duplicates=dupes,total=len(seen),annual=sorted(annual.items()),statementThrough=latest[0]),sourceAudit=dict(used=used,excludedRows=excluded,cash=cash),flows=flows,deposits=deposits,withdrawals=withdrawals,net=deposits-withdrawals,xirr=xirr(flows,value,as_of)*100,annualCategories=[[year,cat,a[0],a[1]] for (year,cat),a in sorted(aggregate.items())],dailyResults=[dict(date=day,**daily.get(day,dict(interest=0.,premiums=0.,fees=0.,withholding=0.,movements=0,net=0.))) for day in [(last_complete-dt.timedelta(days=i)).isoformat() for i in range(4,-1,-1)]],depositComparison=dict(rate=.02,periods=periods))

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--active',type=Path,required=True);p.add_argument('--finished',type=Path,required=True);p.add_argument('--statements',type=Path,nargs='+',required=True);p.add_argument('--filtered',type=Path,nargs='*',default=[]);p.add_argument('--date',type=dt.date.fromisoformat,required=True);p.add_argument('--value',type=number,required=True);p.add_argument('--out',type=Path,required=True);args=p.parse_args()
    result=positions(args.active,args.finished,args.date);result.update(ledger(args.statements,args.value,args.date,args.filtered));result['value']=args.value
    # Output is an aggregate candidate, not an instruction to publish or a complete snapshot.
    args.out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps({'date':args.date.isoformat(),'positions':result['positions'],'movements':result['movements']['total'],'xirr':result['xirr'],'volume':result['volume'],'sourceAudit':result['sourceAudit']},ensure_ascii=False))
if __name__=='__main__':main()
