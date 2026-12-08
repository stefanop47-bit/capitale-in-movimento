package it.capitaleinmovimento.app;
import android.app.Activity;
import android.os.Bundle;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.widget.*;
import android.text.TextWatcher;
import android.text.Editable;
import org.json.*;
import java.net.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.text.NumberFormat;
import java.util.Locale;
public class MainActivity extends Activity {
 final int ink=0xff142c28, green=0xff147b53, deep=0xff064f3b, bg=0xfff4f8f5, muted=0xff51645e;
 LinearLayout body,root,nav; ScrollView scroll;
 JSONObject data; String status="Rilevazione incorporata · 8 dicembre 2026"; int page=0, question=0, score=0; boolean answered=false;
 final String endpoint="https://stefanop47-bit.github.io/capitale-in-movimento/";
 int dp(float v){return Math.round(v*getResources().getDisplayMetrics().density);}
 @Override public void onCreate(Bundle b){super.onCreate(b);getWindow().setStatusBarColor(deep);getWindow().setNavigationBarColor(deep);
 try{data=new JSONObject("{\"history\":[{\"date\":\"2026-12-08\",\"value\":17646.99,\"net\":12764.72,\"xirr\":16.71}],\"positions\":5372,\"volume\":235402.49,\"movements\":{\"total\":962480}}");}catch(Exception e){}
 root=new LinearLayout(this);root.setOrientation(1);root.setBackgroundColor(bg);setContentView(root);
 TextView brand=txt("Capitale in movimento",21,Color.WHITE,true);brand.setBackgroundColor(deep);brand.setPadding(dp(20),dp(17),dp(20),dp(17));root.addView(brand);
 scroll=new ScrollView(this);scroll.setFillViewport(true);root.addView(scroll,new LinearLayout.LayoutParams(-1,0,1));
 body=new LinearLayout(this);body.setOrientation(1);body.setPadding(dp(16),dp(16),dp(16),dp(20));scroll.addView(body);
 nav=new LinearLayout(this);nav.setBackgroundColor(Color.WHITE);root.addView(nav,new LinearLayout.LayoutParams(-1,dp(60)));
 String[] tabs={"Home","Metodo","Simula","Quiz"};for(int i=0;i<tabs.length;i++){final int id=i;Button b1=new Button(this);b1.setText(tabs[i]);b1.setTextSize(12);b1.setAllCaps(false);b1.setTextColor(deep);b1.setPadding(0,0,0,0);nav.addView(b1,new LinearLayout.LayoutParams(0,-1,1));b1.setOnClickListener(v->{page=id;render();});}
 render();refresh();}
 TextView txt(String s,int size,int color,boolean bold){TextView t=new TextView(this);t.setText(s);t.setTextSize(size);t.setTextColor(color);if(bold)t.setTypeface(null,Typeface.BOLD);return t;}
 GradientDrawable shape(int color){GradientDrawable d=new GradientDrawable();d.setColor(color);d.setCornerRadius(dp(14));return d;}
 LinearLayout card(int color){LinearLayout c=new LinearLayout(this);c.setOrientation(1);c.setPadding(dp(17),dp(16),dp(17),dp(16));c.setBackground(shape(color));LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.bottomMargin=dp(12);body.addView(c,p);return c;}
 void add(LinearLayout c,String s,int size,int color,boolean bold){TextView t=txt(s,size,color,bold);t.setPadding(0,dp(4),0,dp(5));c.addView(t);}
 void heading(String s){add(body,s,27,ink,true);}
 void button(LinearLayout c,String text,Runnable run){Button b=new Button(this);b.setText(text);b.setAllCaps(false);b.setTextColor(deep);c.addView(b,new LinearLayout.LayoutParams(-1,-2));b.setOnClickListener(v->run.run());}
 String money(double v){return NumberFormat.getCurrencyInstance(Locale.ITALY).format(v);}
 String percent(double v){return String.format(Locale.ITALY,"%.2f%%",v);}
 void render(){body.removeAllViews();scroll.scrollTo(0,0);if(page==0)home();else if(page==1)method();else if(page==2)simulate();else quiz();}
 JSONObject last(){JSONArray h=data.optJSONArray("history");return h==null||h.length()==0?new JSONObject():h.optJSONObject(h.length()-1);}
 void home(){JSONObject l=last();heading("Il portafoglio");LinearLayout c=card(deep);add(c,"Valore storico rilevato",14,0xffd0e8d9,false);add(c,money(l.optDouble("value",0)),35,Color.WHITE,true);add(c,"XIRR storico dell’intero conto",14,0xffd0e8d9,false);add(c,percent(l.optDouble("xirr",0)),30,0xffb4f0c4,true);add(c,"Guadagno complessivo "+money(l.optDouble("value",0)-l.optDouble("net",0)),16,Color.WHITE,true);add(c,status,12,0xffd0e8d9,false);
 c=card(Color.WHITE);add(c,"Operatività registrata",19,ink,true);add(c,"Posizioni: "+data.optInt("positions"),16,ink,false);add(c,"Volume acquisti: "+money(data.optDouble("volume")),16,ink,false);JSONObject m=data.optJSONObject("movements");if(m!=null)add(c,"Movimenti contabili: "+NumberFormat.getIntegerInstance(Locale.ITALY).format(m.optLong("total")),16,ink,false);button(c,"Aggiorna dati",()->refresh());
 JSONArray companies=data.optJSONObject("loanExposure")==null?null:data.optJSONObject("loanExposure").optJSONArray("companies");
 if(companies!=null){c=card(Color.WHITE);add(c,"Esposizione ai prestiti",19,ink,true);for(int i=0;i<companies.length();i++){JSONObject x=companies.optJSONObject(i);if(x!=null)add(c,x.optString("name")+" · "+money(x.optDouble("capital")),14,ink,false);}}
 add(body,"Dati del diario di investimento, non saldo del tuo conto. Il rendimento storico non garantisce quello futuro.",13,muted,false);}
 void method(){heading("Come funziona il metodo");String[][] steps={{"01 · Seleziona","Valuta rischio, prezzo e società di prestito."},{"02 · Acquista","Impiega il capitale disponibile in una posizione."},{"03 · Rivendi","Proponi sul secondario un premio sufficiente a coprire i costi. La vendita richiede un acquirente."},{"04 · Reinvesti","Riutilizza la liquidità ottenuta dopo una vendita conclusa."}};for(String[] s:steps){LinearLayout c=card(Color.WHITE);add(c,s[0],20,green,true);add(c,s[1],16,ink,false);}
 LinearLayout c=card(Color.WHITE);add(c,"Perché i prestiti?",20,ink,true);add(c,"Il nominale residuo resta stabile tra i rimborsi. È una base per impostare il prezzo di vendita, non una garanzia di valore o di guadagno.",16,ink,false);add(c,"Anche le obbligazioni hanno un nominale, ma le quotazioni di mercato possono oscillare. Anche le Note possono essere vendute in perdita o restare invendute.",15,muted,false);add(c,"Prelievi",19,ink,true);add(c,"Puoi richiedere un prelievo della liquidità disponibile. Per disinvestire occorre un rimborso o una vendita riuscita.",15,ink,false);}
 EditText field(LinearLayout c,String label,String value,boolean signed){add(c,label,14,muted,true);EditText e=new EditText(this);e.setSingleLine(true);e.setInputType(8194 | (signed?4096:0));e.setText(value);e.setTextColor(ink);c.addView(e);return e;}
 double number(EditText e,double fallback){try{double n=Double.parseDouble(e.getText().toString().replace(',','.'));return Double.isNaN(n)||Double.isInfinite(n)?fallback:n;}catch(Exception ex){return fallback;}}
 void watch(EditText e,Runnable run){e.addTextChangedListener(new TextWatcher(){public void beforeTextChanged(CharSequence s,int st,int c,int a){} public void onTextChanged(CharSequence s,int st,int b,int c){run.run();} public void afterTextChanged(Editable e){}});}
 void simulate(){heading("Simulatori");LinearLayout c=card(Color.WHITE);add(c,"Compravendita di una Nota",20,ink,true);EditText capital=field(c,"Capitale (€)","1000",false),premium=field(c,"Premio o sconto (%)","1",true),days=field(c,"Giorni di detenzione","1",false);CheckBox sold=new CheckBox(this);sold.setText("Vendita conclusa");sold.setChecked(true);c.addView(sold);TextView output=txt("",19,green,true);c.addView(output);Runnable update=()->{double n=Math.max(1,Math.min(1e7,number(capital,1000))),p=Math.max(-99,Math.min(100,number(premium,1)))/100,d=Math.max(1,number(days,1)),v=n*(1+p)*.9915,margin=v-n;output.setText(!sold.isChecked()?"Vendita non conclusa: capitale ancora investito.":"Margine: "+money(margin)+"\nIncasso: "+money(v)+"\nAnnualizzato teorico: "+percent(Math.expm1(Math.log(v/n)*365/d)*100));output.setTextColor(sold.isChecked()&&margin>=0?green:ink);};watch(capital,update);watch(premium,update);watch(days,update);sold.setOnCheckedChangeListener((b,x)->update.run());update.run();add(c,"Esempio ipotetico con commissione storica dello 0,85% del prezzo. Interessi e imposte esclusi; l’annualizzazione non è una previsione.",13,muted,false);
 c=card(Color.WHITE);add(c,"Capitale e piano di accumulo",20,ink,true);EditText start=field(c,"Capitale iniziale (€)","1000",false),monthly=field(c,"Versamento mensile (€)","100",false),rate=field(c,"Rendimento annuo ipotetico (%)","8",true),years=field(c,"Anni","20",false);TextView result=txt("",23,green,true);c.addView(result);Runnable growth=()->{double a=Math.max(0,number(start,0)),m=Math.max(0,number(monthly,0)),r=Math.max(-.99,Math.min(1,number(rate,8)/100)),y=Math.max(0,Math.min(50,number(years,20))),rm=Math.expm1(Math.log1p(r)/12),n=Math.round(y*12),f=Math.pow(1+rm,n),end=a*f+m*(Math.abs(rm)<1e-10?n:(f-1)/rm);result.setText(money(end));};watch(start,growth);watch(monthly,growth);watch(rate,growth);watch(years,growth);growth.run();add(c,"Versamenti a fine mese. Scenario matematico, non previsione.",13,muted,false);}
 final String[] qs={"Investi 1.000 € al 10% annuo. Quanto guadagni in un anno?","Acquisti a 1.000 € e rivendi a 1.010 €. Con commissione dello 0,85% sul prezzo di vendita, quanto resta?","Se realizzi quel margine in un giorno, quale rendimento composto annualizzato teorico ottieni?"};
 final String[][] opts={{"10 €","100 €","1.000 €"},{"10 €","1,415 €","0,15 €"},{"0,1415%","10%","67,55%"}};
 final int[] correct={1,1,2};
 final String[] why={"1.000 × 10% = 100 €.","10 − 8,585 = 1,415 €.","(1 + 0,001415)^365 − 1. Il guadagno effettivo resta 1,415 €. La proiezione richiede cicli identici, senza perdite."};
 void quiz(){heading("Mini quiz");LinearLayout c=card(Color.WHITE);if(question>=3){add(c,"Risultato: "+score+"/3",26,green,true);button(c,"Ricomincia",()->{question=0;score=0;answered=false;render();});return;}add(c,"Domanda "+(question+1)+" di 3",14,muted,true);add(c,qs[question],20,ink,true);answered=false;TextView feedback=txt("",16,ink,false);Button[] bs=new Button[3];for(int i=0;i<3;i++){final int j=i;Button b=new Button(this);bs[i]=b;b.setAllCaps(false);b.setText(opts[question][i]);c.addView(b);b.setOnClickListener(v->{if(answered)return;answered=true;if(j==correct[question])score++;for(Button x:bs)x.setEnabled(false);bs[correct[question]].setTextColor(green);feedback.setText((j==correct[question]?"Esatto! ":"Risposta corretta: "+opts[question][correct[question]]+". ")+why[question]);});}c.addView(feedback);button(c,"Prossima",()->{if(answered){question++;render();}});}
 void refresh(){status="Aggiornamento in corso";if(page==0)render();new Thread(()->{try{HttpsURLConnectionWrapper ignored=null;HttpURLConnection con=(HttpURLConnection)new URL(endpoint).openConnection();con.setConnectTimeout(12000);con.setReadTimeout(12000);con.setRequestProperty("User-Agent","CapitaleInMovimento/0.1");String html;try(InputStream in=con.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] b=new byte[8192];int n;while((n=in.read(b))!=-1){if(out.size()+n>4000000)throw new IOException("Risposta troppo grande");out.write(b,0,n);}html=new String(out.toByteArray(),StandardCharsets.UTF_8);}finally{con.disconnect();}String marker="<script id=\"portfolio-data\" type=\"application/json\">";int start=html.indexOf(marker);if(start<0)throw new IOException("Dati assenti");start+=marker.length();int end=html.indexOf("</script>",start);if(end<0)throw new IOException("Dati incompleti");JSONObject d=new JSONObject(html.substring(start,end));JSONArray h=d.getJSONArray("history");if(h.length()==0)throw new IOException("Dati vuoti");String date=h.getJSONObject(h.length()-1).getString("date");runOnUiThread(()->{data=d;status="Rilevazione del "+date;if(page==0)render();});}catch(Exception e){runOnUiThread(()->{status="Aggiornamento non disponibile · ultimi dati caricati ("+last().optString("date")+")";if(page==0)render();});}}).start();}
 private static class HttpsURLConnectionWrapper {}
}