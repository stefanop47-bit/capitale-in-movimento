function buildXlsx(report){
 const encode=s=>{const out=[];for(const ch of s){const c=ch.codePointAt(0);if(c<128)out.push(c);else if(c<2048)out.push(192|(c>>6),128|(c&63));else if(c<65536)out.push(224|(c>>12),128|((c>>6)&63),128|(c&63));else out.push(240|(c>>18),128|((c>>12)&63),128|((c>>6)&63),128|(c&63));}return new Uint8Array(out);};
 const escape=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
 const col=n=>{let s="";for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s;};
 const root="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
 const rel="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
 const pkg="http://schemas.openxmlformats.org/package/2006/relationships";
 const decl='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 const files={};
 files["[Content_Types].xml"]=decl+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+report.sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join("")+'</Types>';
 files["_rels/.rels"]=decl+'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>';
 files["xl/workbook.xml"]=decl+'<workbook xmlns="'+root+'" xmlns:r="'+rel+'"><sheets>'+report.sheets.map((s,i)=>'<sheet name="'+escape(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join("")+'</sheets></workbook>';
 files["xl/_rels/workbook.xml.rels"]=decl+'<Relationships xmlns="'+pkg+'">'+report.sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join("")+'<Relationship Id="rId'+(report.sheets.length+1)+'" Type="'+rel+'/styles" Target="styles.xml"/></Relationships>';
 
 // Workbook appearance: styles are assigned by metric and sheet rather than by raw value.
 const fonts=[['263E38',11,false],['FFFFFF',11,true],['FFFFFF',17,true],['175A44',11,true],['225773',11,true],['785923',10,false],['51645E',10,false],['922E35',11,true],['654A8A',11,true],['12655D',11,true],['805C19',11,true]];
 const fills=['none','gray125','174D40','E8F3EC','F3F7F9','245B77','E5EFF7','FFF4DD','FFFFFF','D8E9DB','D4EFDC','E5F7E9','F9DADB','FFF0F0','D7E8FC','E9F2FC','E9DDF8','F4ECFC','CDEEE7','E2F5EF','FFE6AD','FFF3D6','EDF2F5'];
 const formatCodes=[['164','#,##0.00 "€";[Red]-#,##0.00 "€";0.00 "€"'],['165','#,##0;[Red]-#,##0;0'],['166','0.00%;[Red]-0.00%;0.00%'],['167','dd/mm/yyyy']];
 const styleDefs=[];const styleMap={};
 function style(key,font,fill,fmt=0,align='left',wrap=true,border=0){styleMap[key]=styleDefs.length;styleDefs.push('<xf numFmtId="'+fmt+'" fontId="'+font+'" fillId="'+fill+'" borderId="'+border+'" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="'+align+'" vertical="center" wrapText="'+(wrap?1:0)+'"/></xf>');}
 style('normal',0,0);style('title',2,2);style('header',1,5,0,'left',true);style('section',1,2);style('note',6,4);style('warning',5,7);style('blank',0,0);
 const formats={text:0,money:164,count:165,percent:166,date:167,number:4};
 for(const [key,fmt] of Object.entries(formats)){const align=key==='text'?'left':'right';style('plain-'+key,0,8,fmt,align,true,1);style('stripe-'+key,0,4,fmt,align,true,1);style('total-'+key,3,9,fmt,align,true,1);style('metric-'+key,4,6,fmt,align,true,1);}
 for(const [key,fmt] of Object.entries(formats)){const align=key==='text'?'left':'right';for(const [tone,font,strong,light] of [['gain',3,10,11],['cost',7,12,13],['blue',4,14,15],['violet',8,16,17],['teal',9,18,19],['amber',10,20,21]]){style(tone+'-'+key,font,strong,fmt,align,true,1);style(tone+'-light-'+key,font,light,fmt,align,true,1);}}
 const fontXml=fonts.map(([color,size,bold])=>'<font>'+(bold?'<b/>':'')+'<sz val="'+size+'"/><color rgb="FF'+color+'"/><name val="Calibri"/></font>').join('');
 const fillXml=fills.map((color,i)=>i<2?'<fill><patternFill patternType="'+color+'"/></fill>':'<fill><patternFill patternType="solid"><fgColor rgb="FF'+color+'"/><bgColor indexed="64"/></patternFill></fill>').join('');
 files["xl/styles.xml"]=decl+'<styleSheet xmlns="'+root+'"><numFmts count="'+formatCodes.length+'">'+formatCodes.map(([id,code])=>'<numFmt numFmtId="'+id+'" formatCode="'+escape(code)+'"/>').join('')+'</numFmts><fonts count="'+fonts.length+'">'+fontXml+'</fonts><fills count="'+fills.length+'">'+fillXml+'</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="hair"><color rgb="FFE1E9E4"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="'+styleDefs.length+'">'+styleDefs.join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
 const isSummary=()=>false;
 const rowKind=(s,r,k)=>k===0?'header':k%2?'stripe':'plain';
 const kindOf=(s,r,j,v,k)=>v&&typeof v==='object'?({2:'date',3:'percent',4:'count',5:'number'}[v.style]||'money'):typeof v==='number'?'money':'text';
 const toneFor=(nm,r,j,v,k,kind,metric)=>k===0?'':metric==='percent'?'violet':metric==='money'?(typeof v==='number'&&v<0?'cost':'teal'):'blue';
 report.sheets.forEach((s,i)=>{
  const count=Math.max(...s.rows.map(r=>r.length)),lastCol=col(count-1),nm=s.name;
  const widths=s.rows[0].map((x,i)=>Math.min(83,Math.max(14,String(x).length+4,...s.rows.slice(1,151).map(a=>typeof a[i]==='string'?a[i].length+4:17))));
  const cols=Array.from({length:count},(_,j)=>'<col min="'+(j+1)+'" max="'+(j+1)+'" width="'+(widths[j]||21)+'" customWidth="1"/>').join('');
  const merges=[];
  const body=s.rows.map((r,k)=>{
   const kind=rowKind(nm,r,k),nr=k+1;
   let mergeFrom=-1;
   const populated=r.map((v,j)=>v!==''&&v!=null?j:-1).filter(j=>j>=0);
   if(count>1&&populated.length===1&&populated[0]===0&&['title','section','note'].includes(kind))mergeFrom=0;
   if(count>2&&populated.length===2&&populated[0]===0&&populated[1]===1&&['note','warning'].includes(kind)&&typeof r[1]==='string')mergeFrom=1;
   if(mergeFrom>=0)merges.push(col(mergeFrom)+nr+':'+lastCol+nr);
   let h=kind==='title'?34:kind==='header'?31:kind==='section'?25:kind==='blank'?11:22;
   for(const [j,v] of r.entries()){if(typeof v!=='string'||!v||kind==='blank')continue;const w=mergeFrom===j?widths.slice(j,count).reduce((a,b)=>a+b,0):widths[j]||21;h=Math.max(h,Math.min(96,Math.ceil(v.length/Math.max(10,w*.84))*15+8));}
   const cells=Array.from({length:count},(_,j)=>{
    if(mergeFrom>=0&&j>mergeFrom)return '';
    const v=r[j]??'',ref=col(j)+nr,metric=kindOf(nm,r,j,v,k);
    let st;
    if(['title','header','section','note','warning','blank'].includes(kind))st=kind;
    else st=kind+'-'+metric;
    if(kind==='warning'&&typeof v==='number')st='total-'+metric;
    if(kind==='note'&&typeof v==='number')st='plain-'+metric;
    if((kind==='plain'||kind==='stripe')&&nm==='Confronto 2%'&&j===7)st='metric-'+metric;
    const tone=toneFor(nm,r,j,v,k,kind,metric);
    if(tone&&v!==''&&v!=null){const light=kind!=='total'&&kind!=='warning'&&(j===0||k%2===0)&&!(nm==='Confronto 2%'&&j===7);st=tone+(light?'-light-':'-')+metric;}
    const attr=' r="'+ref+'" s="'+styleMap[st]+'"';
    if(v==='')return '<c'+attr+'/>';
    if(typeof v==='number')return '<c'+attr+'><v>'+v+'</v></c>';
    if(v&&typeof v==='object'){const f=v.f?'<f>'+escape(v.f)+'</f>':'';return '<c'+attr+'>'+f+'<v>'+Number(v.v)+'</v></c>';}
    return '<c'+attr+' t="inlineStr"><is><t xml:space="preserve">'+escape(v)+'</t></is></c>';
   }).join('');
   return '<row r="'+nr+'" ht="'+h+'" customHeight="1">'+cells+'</row>';
  }).join('');
  const freeze=isSummary(nm)?(nm==='Sintesi Mintos'?4:3):1;
  const filterEnd=s.rows.length;
  const filter=filterEnd>1?'<autoFilter ref="A1:'+lastCol+filterEnd+'"/>':'';
  const mergeXml=merges.length?'<mergeCells count="'+merges.length+'">'+merges.map(ref=>'<mergeCell ref="'+ref+'"/>').join('')+'</mergeCells>':'';
  const views='<sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="'+freeze+'" topLeftCell="A'+(freeze+1)+'" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A'+(freeze+1)+'" sqref="A'+(freeze+1)+'"/></sheetView></sheetViews>';
  files["xl/worksheets/sheet"+(i+1)+".xml"]=decl+'<worksheet xmlns="'+root+'"><sheetPr><tabColor rgb="'+(isSummary(nm)?'FF174D40':nm.includes('Controlli')||nm==='Metodologia'?'FFB28742':'FF245B77')+'"/></sheetPr><dimension ref="A1:'+lastCol+s.rows.length+'"/>'+views+'<sheetFormatPr defaultRowHeight="19"/><cols>'+cols+'</cols><sheetData>'+body+'</sheetData>'+filter+mergeXml+'</worksheet>';
 });
  const crc=b=>{let n=0xffffffff;for(const x of b){n^=x;for(let k=0;k<8;k++)n=(n>>>1)^((n&1)?0xedb88320:0);}return (n^0xffffffff)>>>0;};
 const header=(n,fn)=>{const arr=new Uint8Array(n),d=new DataView(arr.buffer);fn((p,v)=>d.setUint16(p,v,true),(p,v)=>d.setUint32(p,v,true));return arr;};
 let offset=0,centralSize=0;const local=[],central=[];
 for(const [name,value] of Object.entries(files)){const fn=encode(name),b=encode(value),c=crc(b);const l=header(30,(w,d)=>{d(0,0x04034b50);w(4,20);w(6,2048);w(12,0x5d81);d(14,c);d(18,b.length);d(22,b.length);w(26,fn.length);});const h=header(46,(w,d)=>{d(0,0x02014b50);w(4,20);w(6,20);w(8,2048);w(14,0x5d81);d(16,c);d(20,b.length);d(24,b.length);w(28,fn.length);d(42,offset);});local.push(l,fn,b);central.push(h,fn);offset+=l.length+fn.length+b.length;centralSize+=h.length+fn.length;}
 const end=header(22,(w,d)=>{d(0,0x06054b50);w(8,central.length/2);w(10,central.length/2);d(12,centralSize);d(16,offset);});
 const result=new Uint8Array(offset+centralSize+22);let p=0;for(const chunk of [...local,...central,end]){result.set(chunk,p);p+=chunk.length;}return result;
}
function downloadFile(filename,body,mime){
 const a=document.createElement('a'),u=URL.createObjectURL(new Blob([body],{type:mime}));
 a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)
}
function exportBook(name,sheets){downloadFile(name+'.xlsx',buildXlsx({sheets}),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}
const countCell=v=>({v,style:4}),pctCell=v=>v==null?'n.d.':({v,style:3}),dateCell=d=>({v:Date.parse(d+'T00:00:00Z')/86400000+25569,style:2});
