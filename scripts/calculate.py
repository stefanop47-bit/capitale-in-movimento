"""Reconcile and value only loan Notes. Inputs private. The public file never includes an ISIN."""
import sys,math,json,collections,datetime as dt
from math import fsum
from collections import Counter,defaultdict
from pathlib import Path
from scipy.optimize import brentq
D=dt.date.fromisoformat
def roots(c):
    # All real log daily factors z for which sum c_k*exp(k*z) is zero.
    # Split at stationary points after dividing by exp(pivot*z).
    # Pivot at the first sign change removes one variation at each recursion.
    if len(c)<2:return []
    first=c[0][1]
    j=next((j for j,t in enumerate(c) if t[1]*first<0),None)
    if j is None:return []
    def f(z):
        anchor=c[-1][0] if z>0 else c[0][0]
        return fsum(v*math.exp((k-anchor)*z) for k,v in c)
    # finite dominance bounds in log space
    b=max(5.,math.log(fsum(abs(v) for k,v in c)/min(abs(first),abs(c[-1][1])))+4)
    extrema=[]
    if any(v*first>0 for k,v in c[j:]):
        # If all prefix sums up to penultimate in date order have
        # the same sign as the first cash flow in date order, and
        # the total is of opposite sign, there is one unique IRR.
        agg=0;ok=True
        for k,v in reversed(c[1:]):
            agg+=v
            if agg*c[-1][1]<0:ok=False;break
        if not (ok and (agg+first)*c[-1][1]<=0):
            p=c[j-1][0]
            vals=[(k,v*(k-p)) for k,v in c if k!=p]
            scale=max(abs(v) for k,v in vals)
            extrema=[z for z in roots([(k,v/scale) for k,v in vals]) if -b<z<b]
    pts=[-b]+extrema+[b]
    res=[];L=pts[0];u=f(L)
    for R in pts[1:]:
        v=f(R)
        if R!=b and abs(v)<=1e-13*fsum(abs(n)*math.exp((k-(c[-1][0] if R>0 else c[0][0]))*R) for k,n in c):
            v=0;res.append(R)
        if u*v<0:
            res.append(brentq(f,L,R,xtol=1.e-17,rtol=1.e-14,maxiter=180))
        L=R;u=v
    return sorted(res)
def irr(data):
    t=max(data)
    c=[((D(t)-D(day)).days,v) for day,v in sorted(data.items(),reverse=True) if abs(v)>1e-10]
    if len(c)<2:return None,'Un solo giorno' if c else 'Flussi nulli'
    if all(v*c[0][1]>0 for k,v in c):return None,'Un solo segno'
    rr=roots(c)
    if len(rr)!=1:return None,('Più soluzioni' if rr else 'Nessuna soluzione')
    lr=rr[0]*365
    if lr>36 or lr< -33:return None,'Limite numerico'
    val=math.expm1(lr)
    residual=fsum(v*math.exp((k-(c[-1][0] if lr>0 else c[0][0]))*rr[0]) for k,v in c)
    assert abs(residual)<1.e-6, residual
    return val,'OK'
fields=['isin','name','country','state','first','last','days','buys','sale','repaid','interest','spread','fees','tax','cash','balance','pending','pprincipal','end','profit','xirr','quality','sales','purchases','n','both','marketbuy','gap','diff','manual','late','remainingTerm']
def run(src,dest):
    z=json.load(open(src));a=z['a'];b=z['b'];dd=z['rows'];stamp=z['cutoff'];asof=stamp[:10]
    curves=defaultdict(lambda:defaultdict(float));daily=defaultdict(lambda:[0.]*5);records=[];cohorts=Counter();annual=defaultdict(lambda:[0.,0.,0.]);annual_count=Counter()
    def entry(t,k,v):
        day=t[:10];r=daily[day];r[4]+=1
        g=annual[day[:4]]
        if k in (6,8,10,11,12):r[0]+=v
        if k==3:r[1]+=v
        if k in (4,13):r[2]+=v
        if k==7:r[3]+=v
        if k==1 or (k==2 and v<0):g[0]-=v
        if k==2 and v>0:g[1]+=v
        if k in (5,9):g[2]+=v
    for i,rs in dd.items():
        both=i in a and i in b;active=i in a
        q=a.get(i) or b[i];name=q['name'];res=q['remaining'];pending=q['pending']
        if both:assert b[i]['pending']==pending and b[i]['name']==name
        d=defaultdict(float);amount=Counter();counts=Counter();sales=[]
        for t,k,v in rs:
            day=t[:10];d[day]+=v
            entry(t,k,v)
            kk=22 if k==2 and v<0 else k
            amount[kk]+=v;counts[kk]+=1
            if kk==2:sales.append((day,v))
        invest=-amount[1]-amount[22];sold=amount[2];imm=amount[5]+amount[9]
        gap=invest-sold-imm-res
        pp=min(max(0,gap),pending)
        assert abs(gap-pp)<.01,(i,gap,pp,pending)
        end=res+pp
        # One quote per ISIN. No market adjustment or non-cash interest.
        state='Attivo' if active else 'Con sospesi' if pending>0 else 'Concluso'
        cash=fsum(d.values());first=min(d);last=max(d)
        if end>0:d[asof]+=end
        days=(D(max(d))-D(first)).days
        rate,reason=irr(d)
        interest=sum(amount[k] for k in (6,8,10,11))
        broker=fsum(x[i]['reported'] for x in (a,b) if i in x)
        rec=dict(zip(fields,[i,name,q['country'],state,first,last,days,invest,sold,imm,interest,amount[3],amount[4],amount[7],cash,res,pending,pp,end,cash+end,rate,reason,len(sales),counts[1]+counts[22],len(rs),both,-amount[22],gap-pp,invest-broker,q['manual'],bool(i in b and last>b[i]['finished']),q['maturity']]))
        assert len(rec)==len(fields)
        records.append(rec);annual_count[first[:4]]+=1
        ids=[name,'Totale',state]
        if not amount[22] and not sold:ids.append('Mai secondario')
        else:ids.append('Con secondario')
        if not amount[22] and sold:
            if all(day<=q['maturity'] for day,v in sales):
                gross=d.copy();model=d.copy()
                ids.append('Vendute');ids.append('Trattenute');ids.append('Trattenute0')
                # Both comparison series before withholding. Remove spread, fee & sale.
                due=min(q['maturity'],asof)
                for t,k,v in rs:
                    if k==7:
                        gross[t[:10]]-=v;model[t[:10]]-=v
                        for label in ('Vendute','Trattenute','Trattenute0'):curves[label][t[:10]]-=v
                    if k in (2,3,4):
                        model[t[:10]]-=v
                        for label in ('Trattenute','Trattenute0'):curves[label][t[:10]]-=v
                for day,v in sales:
                    curves['Trattenute'][due]+=v*(1+q['rate']/100*(D(due)-D(day)).days/365)
                    curves['Trattenute0'][due]+=v
                    model[due]+=v*(1+q['rate']/100*(D(due)-D(day)).days/365)
                rec['observed']=irr(gross)[0];rec['whatif']=irr(model)[0];rec['sim']=True
            else:cohorts['excluded']+=1
        for label in ids:
            cohorts[label]+=1
            for day,v in d.items():curves[label][day]+=v
    for t,k,v in z['extra']:
        if t in z['parties']:curves[z['parties'][t]][t[:10]]+=v
        entry(t,k,v);curves['Totale'][t[:10]]+=v
    def total(k,rs=records):return fsum(t[k] for t in rs)
    def summary(label,rs):
        rate,reason=irr(curves[label])
        ss={k:total(k,rs) for k in ['buys','sale','repaid','interest','spread','fees','tax','cash','balance','pending','pprincipal','end','profit','marketbuy','sales','purchases','n','gap']}
        return dict(name=label,count=len(rs),open=sum(t['state']=='Attivo' for t in rs),xirr=rate,quality=reason,first=min(curves[label]),**ss)
    out=summary('Totale',records)
    for t,k,v in z['extra']:
        out['interest' if k==12 else 'fees']+=v;out['cash']+=v;out['profit']+=v;out['n']+=1
    out['n']=int(out['n'])
    assert abs(out['profit']-fsum(curves['Totale'].values()))<1e-6
    firms=[summary(name,[r for r in records if r['name']==name]) for name in sorted(set(r['name'] for r in records))]
    for f in firms:
        for t,k,v in z['extra']:
            if z['parties'].get(t)==f['name']:
                f['interest']+=v;f['cash']+=v;f['profit']+=v;f['n']+=1
    firms.sort(key=lambda t:-t['balance'])
    out['unassigned']=fsum(v for t,k,v in z['extra'])
    phases=[summary(l,[r for r in records if r['state']==l]) for l in ['Concluso','Attivo','Con sospesi']]
    dailyrows=[]
    for day,vals in sorted(daily.items()):dailyrows.append([day]+vals[:4]+[int(vals[4]),fsum(vals[:4])])
    # Loan flows (no terminal valuation) at daily frequency for replication.
    raw=curves['Totale'].copy();raw[asof]-=out['end']
    def variant(v):
        xs=raw.copy();xs[asof]+=v;return irr(xs)[0]
    s={'data':stamp,'global':out,'states':phases,'firms':firms,'cases':{l:[cohorts[l],irr(curves[l])[0],fsum(curves[l].values())] for l in ['Mai secondario','Con secondario','Vendute','Trattenute','Trattenute0']},'excluded':cohorts['excluded'],'sensitivity':[[v,variant(v)] for v in [out['balance'],out['end'],out['balance']+out['pending'],out['end']*.95]],'extras':len(z['extra']),'count':len(a)+len(b),'both':len(a.keys()&b.keys()),'duplicatedPending':fsum(b[i]['pending'] for i in a if i in b),'annual':[[y]+v+[annual_count[y]] for y,v in sorted(annual.items())],'irrStatus':dict(Counter(r['quality'] for r in records)),'reportedDifference':sum(abs(r['diff'])>1e-6 for r in records),'cashflow':[[d,v] for d,v in sorted(raw.items())],'days':dailyrows}
    s['salesOpen']=sum(r['sales']>0 and r['state']=='Attivo' for r in records)
    s['customFees']=fsum(v for t,k,v in z['extra'] if k==13)
    s['firmExtras']=len(z['parties'])
    s['raw']=z['raw'];s['unique']=z['unique']
    s['duplicateCount']=sum(b[i]['pending']>0 for i in a if i in b)
    s['funding']={}
    for l in ['Vendute','Trattenute']:
        path=[];x=0
        for day,v in sorted(curves[l].items()):
            x+=v;path.append(x)
        s['funding'][l]=-min(path)
    s['anyPending']=sum(r['pending']>0 for r in records)
    for key in ['days','cashflow']:
        assert s[key][-1][0]==asof
    s['byMonth']=[]
    for month in sorted(set(r[0][:7] for r in dailyrows)):
        aa=[x for x in dailyrows if x[0][:7]==month]
        s['byMonth'].append([month]+[fsum(x[j] for x in aa) for j in range(1,7)])
    folder=Path(dest);folder.mkdir(exist_ok=True,parents=True)
    for name,obj in [('summary',s),('private',records)]:
        (folder/(name+'.json')).write_text(json.dumps(obj,ensure_ascii=False,allow_nan=False,separators=(',',':')))
    print(out);print(s['cases'],s['excluded'],s['irrStatus'],s['sensitivity'])
    print([(p['name'],p['count'],p['xirr'],p['profit']) for p in phases])
    print('firms',[(p['name'],round(p['xirr'] or 0,4),p['quality']) for p in firms])
if __name__=='__main__':run(*sys.argv[1:])
