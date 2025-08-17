import React, { useEffect, useMemo, useState } from "react";
import { Download, Upload, Settings, Receipt, Users, Wallet, Package, Printer, Plus, Trash2, Search, FileDown } from "lucide-react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

type Partner = { id: string; name: string };
type InvestTxn = { id: string; date: string; partnerId: string; amount: number; note?: string };
type Item = { id: string; sku: string; name: string; buy: number; sell: number; qtyOnHand: number };
type Sale = { id: string; date: string; invoice: string; sku: string; qty: number; unitPrice?: number; customer?: string; status?: "Paid" | "Unpaid"; discountAmount?: number };

type DB = {
  partners: Partner[];
  investTxns: InvestTxn[];
  items: Item[];
  sales: Sale[];
  settings: { currency: string; businessName?: string; businessAddress?: string; phone?: string; logoUrl?: string; invoiceNotes?: string };
};

const LS_KEY = "simple-pos-db-v2";
const uid = (p = "id") => `${p}_${Math.random().toString(36).slice(2, 9)}`;
const today = () => new Date().toISOString().slice(0, 10);

export default function App() {
  const [db, setDb] = useState<DB>(() => {
    try { const raw = localStorage.getItem(LS_KEY); if (raw) return JSON.parse(raw) as DB; } catch {}
    return seed();
  });

  const [tab, setTab] = useState<"summary"|"partners"|"invest"|"items"|"sales"|"invoice">("summary");
  const [selectedSaleId, setSelectedSaleId] = useState<string | null>(null);
  const selectedSale = useMemo(() => (db.sales.length ? db.sales.find(s => s.id === selectedSaleId) || db.sales[0] : null), [db.sales, selectedSaleId]);

  useEffect(() => { localStorage.setItem(LS_KEY, JSON.stringify(db)); }, [db]);

  const itemBySku = useMemo(() => Object.fromEntries(db.items.map(i => [i.sku, i] as const)), [db.items]);
  const salesEnriched = useMemo(() => db.sales.map(s => {
    const item = itemBySku[s.sku];
    const unitPrice = s.unitPrice ?? item?.sell ?? 0;
    const buy = item?.buy ?? 0;
    const lineTotal = (s.qty || 0) * unitPrice;
    const cogs = (s.qty || 0) * buy;
    const profit = lineTotal - cogs;
    const discount = Math.max(0, s.discountAmount || 0);
    const amountDue = Math.max(0, lineTotal - discount);
    return { ...s, itemName: item?.name ?? "", unitPrice, lineTotal, cogs, profit, discount, amountDue };
  }), [db.sales, itemBySku]);

  const totals = useMemo(() => {
    const totalInvested = db.investTxns.reduce((a,b)=>a+(b.amount||0),0);
    const totalSales = salesEnriched.reduce((a,b)=>a+b.amountDue,0);
    const cogs = salesEnriched.reduce((a,b)=>a+b.cogs,0);
    const grossProfit = totalSales - cogs;
    const inventoryValue = db.items.reduce((a,b)=>a + b.buy * b.qtyOnHand, 0);
    return { totalInvested, totalSales, cogs, grossProfit, inventoryValue };
  }, [db.investTxns, salesEnriched, db.items]);

  // helpers
  const cur = db.settings.currency;
  const money = (n:number) => `${cur}\u00A0${Number(n||0).toLocaleString(undefined,{maximumFractionDigits:2})}`;
  const addPartner = () => { const name = prompt("Partner name?"); if(!name) return; setDb(d=>({...d, partners:[...d.partners,{id:uid("p"),name}]})); };
  const addInvestTxn = () => setDb(d=>({...d, investTxns:[...d.investTxns, {id:uid("t"), date:today(), partnerId:d.partners[0]?.id, amount:0, note:""}]}));
  const addItem = () => setDb(d=>({...d, items:[...d.items, {id:uid("i"), sku:"", name:"", buy:0, sell:0, qtyOnHand:0}]}));
  const addSale = () => setDb(d=>({...d, sales:[...d.sales, {id:uid("s"), date:today(), invoice:`INV-${String(d.sales.length+1).padStart(4,"0")}`, sku:d.items[0]?.sku||"", qty:1, status:"Unpaid", discountAmount:0}]}));
  const removeById = <T extends {id:string}>(arr:T[], id:string)=>arr.filter(x=>x.id!==id);

  // import/export
  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(db,null,2)], {type:"application/json"});
    const url = URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download="simple-pos-data.json"; a.click(); URL.revokeObjectURL(url);
  };
  const importJSON: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    const f = e.target.files?.[0]; if(!f) return;
    const fr = new FileReader();
    fr.onload = () => { try { setDb(JSON.parse(String(fr.result))); } catch { alert("Invalid JSON"); } };
    fr.readAsText(f);
  };

  // search filters
  const [itemQuery,setItemQuery]=useState("");
  const [saleQuery,setSaleQuery]=useState("");
  const filteredItems = db.items.filter(i => (i.sku+" "+i.name).toLowerCase().includes(itemQuery.toLowerCase()));
  const filteredSales = salesEnriched.filter(s => (s.invoice+" "+s.sku+" "+s.itemName+" "+(s.customer||"")).toLowerCase().includes(saleQuery.toLowerCase()));

  // PDF generation for invoice
  const exportInvoicePDF = async () => {
    const area = document.getElementById("print-area");
    if (!area) return;
    const canvas = await html2canvas(area, {backgroundColor: "#ffffff", scale: 2});
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pageWidth;
    const imgHeight = canvas.height * imgWidth / canvas.width;

    let y = 0;
    while (y < imgHeight) {
      pdf.addImage(imgData, "PNG", 0, -y, imgWidth, imgHeight);
      y += pageHeight;
      if (y < imgHeight) pdf.addPage();
    }
    pdf.save((selectedSale?.invoice || "invoice") + ".pdf");
  };

  return (
    <div className="min-h-screen text-slate-900">
      {/* Top bar */}
      <div className="sticky top-0 z-30 border-b bg-white/80 backdrop-blur print:hidden">
        <div className="mx-auto max-w-7xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-xl bg-slate-900 text-white grid place-items-center font-bold">POS</div>
            <div>
              <div className="font-semibold leading-tight">Simple POS & Invoice</div>
              <div className="text-xs text-slate-500">All data saved locally</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={exportJSON} className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-slate-50"><Download className="h-4 w-4"/>Export</button>
            <label htmlFor="import" className="cursor-pointer inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-slate-50">
              <Upload className="h-4 w-4"/> Import
            </label>
            <input id="import" type="file" accept="application/json" className="hidden" onChange={importJSON}/>
            <div className="hidden md:flex items-center gap-2 text-slate-600 text-sm">
              <Settings className="h-4 w-4"/><span>Currency:</span>
              <input className="h-8 w-20 rounded-md border px-2" value={db.settings.currency} onChange={(e)=>setDb(d=>({...d, settings:{...d.settings, currency:e.target.value}}))}/>
            </div>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 pb-3">
          <div className="grid grid-cols-6 gap-2 text-sm">
            {["summary","partners","invest","items","sales","invoice"].map((t)=>{
              const icons:any={summary:Receipt,partners:Users,invest:Wallet,items:Package,sales:Receipt,invoice:Printer};
              const Ico = icons[t];
              return (
                <button key={t} onClick={()=>setTab(t as any)} className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 ${tab===t?"bg-slate-900 text-white":"bg-slate-100 hover:bg-slate-200"}`}>
                  <Ico className="h-4 w-4"/>{t[0].toUpperCase()+t.slice(1)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 py-6 space-y-6">
        {tab==="summary" && (
          <div className="grid gap-4 md:grid-cols-5">
            <KPI title="Total Invested" value={money(totals.totalInvested)} />
            <KPI title="Total Sales (after discount)" value={money(totals.totalSales)} />
            <KPI title="COGS" value={money(totals.cogs)} />
            <KPI title="Gross Profit" value={money(totals.grossProfit)} />
            <KPI title="Inventory Value" value={money(totals.inventoryValue)} />
          </div>
        )}

        {tab==="partners" && (
          <Section title="Partners" subtitle="Manage partner names. Contributions are in Investments.">
            <Table header={["Name","Total Contributed","Actions"]}>
              {db.partners.length===0 && <EmptyRow text="No partners yet." colSpan={3}/>}
              {db.partners.map(p=>{
                const total = db.investTxns.filter(t=>t.partnerId===p.id).reduce((a,b)=>a+b.amount,0);
                return (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="p-2"><input className="w-full rounded-md border px-2 py-2" value={p.name} onChange={(e)=>setDb(d=>({...d, partners:d.partners.map(x=>x.id===p.id?{...x, name:e.target.value}:x)}))}/></td>
                    <td className="p-2 font-medium">{money(total)}</td>
                    <td className="p-2">
                      <button className="p-2 rounded-md hover:bg-red-50" onClick={()=>setDb(d=>({...d, partners: db.partners.length>1? db.partners.filter(x=>x.id!==p.id) : d.partners }))}><Trash2 className="h-4 w-4"/></button>
                    </td>
                  </tr>
                );
              })}
            </Table>
            <div><button className="inline-flex items-center gap-2 rounded-md bg-slate-900 text-white px-3 py-2" onClick={addPartner}><Plus className="h-4 w-4"/> Add Partner</button></div>
          </Section>
        )}

        {tab==="invest" && (
          <Section title="Investments & Withdrawals" subtitle="Use positive for investment, negative for withdrawal.">
            <Table header={["Date","Partner","Amount","Note","Actions"]}>
              {db.investTxns.length===0 && <EmptyRow text="No transactions yet. Click Add Row." colSpan={5}/>}
              {db.investTxns.map(t=>(
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="p-2"><input type="date" className="rounded-md border px-2 py-2" value={t.date} onChange={(e)=>setDb(d=>({...d, investTxns:d.investTxns.map(x=>x.id===t.id?{...x,date:e.target.value}:x)}))}/></td>
                  <td className="p-2">
                    <select className="rounded-md border px-2 py-2" value={t.partnerId} onChange={(e)=>setDb(d=>({...d, investTxns:d.investTxns.map(x=>x.id===t.id?{...x,partnerId:e.target.value}:x)}))}>
                      {db.partners.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </td>
                  <td className="p-2"><input type="number" className="rounded-md border px-2 py-2 w-40" value={t.amount} onChange={(e)=>setDb(d=>({...d, investTxns:d.investTxns.map(x=>x.id===t.id?{...x,amount:Number(e.target.value)}:x)}))}/></td>
                  <td className="p-2"><input className="rounded-md border px-2 py-2 w-full" value={t.note||""} onChange={(e)=>setDb(d=>({...d, investTxns:d.investTxns.map(x=>x.id===t.id?{...x,note:e.target.value}:x)}))}/></td>
                  <td className="p-2"><button className="p-2 rounded-md hover:bg-red-50" onClick={()=>setDb(d=>({...d, investTxns: db.investTxns.filter(x=>x.id!==t.id)}))}><Trash2 className="h-4 w-4"/></button></td>
                </tr>
              ))}
            </Table>
            <div><button className="inline-flex items-center gap-2 rounded-md bg-slate-900 text-white px-3 py-2" onClick={addInvestTxn}><Plus className="h-4 w-4"/> Add Row</button></div>
          </Section>
        )}

        {tab==="items" && (
          <Section title="Items" subtitle="Keep it simple: SKU, name, prices, and stock.">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"/>
                <input className="rounded-md border pl-8 pr-2 py-2 w-64" placeholder="Search SKU or name" value={itemQuery} onChange={(e)=>setItemQuery(e.target.value)}/>
              </div>
              <button className="inline-flex items-center gap-2 rounded-md bg-slate-900 text-white px-3 py-2" onClick={addItem}><Plus className="h-4 w-4"/> Add Item</button>
            </div>
            <div className="overflow-auto rounded-xl border">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-slate-100 sticky top-0">
                  <tr><th className="p-2 text-left">SKU</th><th className="p-2 text-left">Item Name</th><th className="p-2 text-right">Buy</th><th className="p-2 text-right">Sell</th><th className="p-2 text-right">Qty On Hand</th><th className="p-2">Actions</th></tr>
                </thead>
                <tbody>
                  {filteredItems.length===0 && <tr><td colSpan={6} className="p-6 text-center text-slate-500">No matching items.</td></tr>}
                  {filteredItems.map(i=>(
                    <tr key={i.id} className="hover:bg-slate-50">
                      <td className="p-2"><input className="rounded-md border px-2 py-2" value={i.sku} onChange={(e)=>setDb(d=>({...d, items:d.items.map(x=>x.id===i.id?{...x, sku:e.target.value}:x)}))}/></td>
                      <td className="p-2"><input className="rounded-md border px-2 py-2 w-full" value={i.name} onChange={(e)=>setDb(d=>({...d, items:d.items.map(x=>x.id===i.id?{...x, name:e.target.value}:x)}))}/></td>
                      <td className="p-2 text-right"><input type="number" className="rounded-md border px-2 py-2 w-24 text-right" value={i.buy} onChange={(e)=>setDb(d=>({...d, items:d.items.map(x=>x.id===i.id?{...x, buy:Number(e.target.value)}:x)}))}/></td>
                      <td className="p-2 text-right"><input type="number" className="rounded-md border px-2 py-2 w-24 text-right" value={i.sell} onChange={(e)=>setDb(d=>({...d, items:d.items.map(x=>x.id===i.id?{...x, sell:Number(e.target.value)}:x)}))}/></td>
                      <td className="p-2 text-right"><input type="number" className="rounded-md border px-2 py-2 w-24 text-right" value={i.qtyOnHand} onChange={(e)=>setDb(d=>({...d, items:d.items.map(x=>x.id===i.id?{...x, qtyOnHand:Number(e.target.value)}:x)}))}/></td>
                      <td className="p-2"><button className="p-2 rounded-md hover:bg-red-50" onClick={()=>setDb(d=>({...d, items: d.items.filter(x=>x.id!==i.id)}))}><Trash2 className="h-4 w-4"/></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        )}

        {tab==="sales" && (
          <Section title="Point of Sale" subtitle="Choose a SKU and quantity; set discount in Invoice tab.">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"/>
                <input className="rounded-md border pl-8 pr-2 py-2 w-80" placeholder="Search invoice/SKU/item/customer" value={saleQuery} onChange={(e)=>setSaleQuery(e.target.value)}/>
              </div>
              <button className="inline-flex items-center gap-2 rounded-md bg-slate-900 text-white px-3 py-2" onClick={addSale}><Plus className="h-4 w-4"/> Add Sale</button>
            </div>
            <div className="overflow-auto rounded-xl border">
              <table className="w-full min-w-[1120px] text-sm">
                <thead className="bg-slate-100 sticky top-0">
                  <tr>
                    <th className="p-2 text-left">Date</th><th className="p-2 text-left">Invoice</th><th className="p-2 text-left">SKU</th><th className="p-2 text-left">Item</th>
                    <th className="p-2 text-right">Qty</th><th className="p-2 text-right">Unit Price</th><th className="p-2 text-right">Line Total</th>
                    <th className="p-2 text-right">COGS</th><th className="p-2 text-right">Profit</th><th className="p-2 text-left">Customer</th><th className="p-2 text-left">Status</th><th className="p-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSales.length===0 && <tr><td colSpan={12} className="p-6 text-center text-slate-500">No matching sales.</td></tr>}
                  {filteredSales.map(s=>{
                    const item = itemBySku[s.sku];
                    const itemName = item?.name||"";
                    const lineTotal = s.qty * (s.unitPrice ?? item?.sell ?? 0);
                    const cogs = s.qty * (item?.buy ?? 0);
                    const profit = lineTotal - cogs;
                    return (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="p-2"><input type="date" className="rounded-md border px-2 py-2" value={s.date} onChange={(e)=>setDb(d=>({...d, sales:d.sales.map(x=>x.id===s.id?{...x,date:e.target.value}:x)}))}/></td>
                        <td className="p-2"><input className="rounded-md border px-2 py-2" value={s.invoice} onChange={(e)=>setDb(d=>({...d, sales:d.sales.map(x=>x.id===s.id?{...x,invoice:e.target.value}:x)}))}/></td>
                        <td className="p-2">
                          <select className="rounded-md border px-2 py-2" value={s.sku} onChange={(e)=>setDb(d=>({...d, sales:d.sales.map(x=>x.id===s.id?{...x,sku:e.target.value}:x)}))}>
                            {db.items.map(i=><option key={i.id} value={i.sku}>{i.sku}</option>)}
                          </select>
                        </td>
                        <td className="p-2">{itemName}</td>
                        <td className="p-2 text-right"><input type="number" className="rounded-md border px-2 py-2 w-20 text-right" value={s.qty} onChange={(e)=>setDb(d=>({...d, sales:d.sales.map(x=>x.id===s.id?{...x,qty:Number(e.target.value)}:x)}))}/></td>
                        <td className="p-2 text-right"><input type="number" className="rounded-md border px-2 py-2 w-24 text-right" value={s.unitPrice ?? item?.sell ?? 0} onChange={(e)=>setDb(d=>({...d, sales:d.sales.map(x=>x.id===s.id?{...x,unitPrice:Number(e.target.value)}:x)}))}/></td>
                        <td className="p-2 text-right font-medium">{money(lineTotal)}</td>
                        <td className="p-2 text-right">{money(cogs)}</td>
                        <td className="p-2 text-right"><span className={profit>=0?"text-emerald-600":"text-red-600"}>{money(profit)}</span></td>
                        <td className="p-2"><input className="rounded-md border px-2 py-2" value={s.customer||""} onChange={(e)=>setDb(d=>({...d, sales:d.sales.map(x=>x.id===s.id?{...x,customer:e.target.value}:x)}))}/></td>
                        <td className="p-2">
                          <select className="rounded-md border px-2 py-2" value={s.status||"Unpaid"} onChange={(e)=>setDb(d=>({...d, sales:d.sales.map(x=>x.id===s.id?{...x,status:e.target.value as any}:x)}))}>
                            <option>Unpaid</option><option>Paid</option>
                          </select>
                        </td>
                        <td className="p-2 flex gap-2">
                          <button className="inline-flex items-center gap-2 rounded-md border px-3 py-2" onClick={()=>{setSelectedSaleId(s.id); setTab("invoice");}}><Printer className="h-4 w-4"/>Invoice</button>
                          <button className="p-2 rounded-md hover:bg-red-50" onClick={()=>setDb(d=>({...d, sales: db.sales.filter(x=>x.id!==s.id)}))}><Trash2 className="h-4 w-4"/></button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="text-xs text-slate-600 mt-2">Totals — Sales (after discount): {money(totals.totalSales)} | COGS: {money(totals.cogs)} | Profit: {money(totals.grossProfit)}</div>
          </Section>
        )}

        {tab==="invoice" && (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 print:hidden">
              <Section title="Invoice Settings" subtitle="Set your business details and choose a sale.">
                <label className="block text-sm mb-1">Business Name</label>
                <input className="rounded-md border px-2 py-2 w-full mb-2" value={db.settings.businessName||""} onChange={(e)=>setDb(d=>({...d, settings:{...d.settings, businessName:e.target.value}}))}/>
                <label className="block text-sm mb-1">Address</label>
                <input className="rounded-md border px-2 py-2 w-full mb-2" value={db.settings.businessAddress||""} onChange={(e)=>setDb(d=>({...d, settings:{...d.settings, businessAddress:e.target.value}}))}/>
                <label className="block text-sm mb-1">Phone</label>
                <input className="rounded-md border px-2 py-2 w-full mb-2" value={db.settings.phone||""} onChange={(e)=>setDb(d=>({...d, settings:{...d.settings, phone:e.target.value}}))}/>
                <label className="block text-sm mb-1">Logo URL</label>
                <input className="rounded-md border px-2 py-2 w-full mb-2" value={db.settings.logoUrl||""} onChange={(e)=>setDb(d=>({...d, settings:{...d.settings, logoUrl:e.target.value}}))}/>
                <label className="block text-sm mb-1">Footer Notes</label>
                <input className="rounded-md border px-2 py-2 w-full mb-4" value={db.settings.invoiceNotes||"Thank you for your business!"} onChange={(e)=>setDb(d=>({...d, settings:{...d.settings, invoiceNotes:e.target.value}}))}/>

                <label className="block text-sm mb-1">Select Sale / Invoice</label>
                <select className="rounded-md border px-2 py-2 w-full mb-3" value={selectedSale?.id||""} onChange={(e)=>setSelectedSaleId(e.target.value)}>
                  {salesEnriched.map(s=><option key={s.id} value={s.id}>{s.invoice} — {s.itemName}</option>)}
                </select>

                <label className="block text-sm mb-1">Discount Amount ({db.settings.currency})</label>
                <input type="number" min="0" className="rounded-md border px-2 py-2 w-full mb-3"
                  value={selectedSale?.discountAmount ?? 0}
                  onChange={(e)=>{
                    const val = Math.max(0, Number(e.target.value));
                    setDb(d=>({...d, sales: d.sales.map(x=>x.id===(selectedSale?.id||"") ? {...x, discountAmount: val} : x)}));
                  }}/>

                <div className="flex gap-2">
                  <button onClick={()=>window.print()} className="inline-flex items-center gap-2 rounded-md bg-slate-900 text-white px-3 py-2"><Printer className="h-4 w-4"/>Print</button>
                  <button onClick={exportInvoicePDF} className="inline-flex items-center gap-2 rounded-md border px-3 py-2"><FileDown className="h-4 w-4"/>Export PDF</button>
                </div>
                <div className="text-xs text-slate-500 mt-2">Set customer & status from the POS table.</div>
              </Section>
            </div>

            <div id="print-area" className="lg:col-span-2 bg-white rounded-2xl border shadow-sm p-8">
              {!selectedSale ? (
                <div className="text-slate-500">No sale selected. Go to POS and create a sale first.</div>
              ) : (
                <InvoiceDoc sale={salesEnriched.find(s=>s.id===selectedSale.id)!} settings={db.settings} money={money} />
              )}
            </div>
          </div>
        )}

        {tab!=="summary" && tab!=="invoice" && (
          <div className="grid md:grid-cols-5 gap-4">
            <KPI title="Total Invested" value={money(totals.totalInvested)} />
            <KPI title="Sales (after discount)" value={money(totals.totalSales)} />
            <KPI title="COGS" value={money(totals.cogs)} />
            <KPI title="Gross Profit" value={money(totals.grossProfit)} />
            <KPI title="Inventory Value" value={money(totals.inventoryValue)} />
          </div>
        )}

        <footer className="text-center text-xs text-slate-500 print:hidden">Data stored locally in this browser. Export regularly for backup.</footer>
      </main>
    </div>
  );
}

function Section({title, subtitle, children}:{title:string; subtitle?:string; children:React.ReactNode}){
  return (
    <div className="rounded-2xl border bg-white shadow-sm p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-lg font-semibold">{title}</div>
          {subtitle && <div className="text-sm text-slate-500">{subtitle}</div>}
        </div>
      </div>
      {children}
    </div>
  );
}

function KPI({title, value}:{title:string; value:string}){
  return (
    <div className="rounded-2xl border bg-white shadow-sm p-4">
      <div className="text-xs text-slate-500">{title}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
}

function Table({header, children}:{header:string[]; children:React.ReactNode}){
  return (
    <div className="overflow-auto rounded-xl border">
      <table className="w-full text-sm">
        <thead className="bg-slate-100 sticky top-0">
          <tr>{header.map((h)=>(<th key={h} className="p-2 text-left">{h}</th>))}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function EmptyRow({ text, colSpan }:{text:string; colSpan:number}){
  return (<tr><td colSpan={colSpan} className="p-6 text-center text-slate-500">{text}</td></tr>);
}

function InvoiceDoc({ sale, settings, money }:{ sale: any; settings: DB["settings"]; money:(n:number)=>string }){
  return (
    <div className="max-w-[794px] mx-auto text-sm">
      <div className="flex items-start justify-between gap-6">
        <div>
          <div className="text-2xl font-semibold">{settings.businessName || "Your Business"}</div>
          {settings.businessAddress && <div className="text-slate-600 whitespace-pre-line">{settings.businessAddress}</div>}
          {settings.phone && <div className="text-slate-600">Phone: {settings.phone}</div>}
        </div>
        {settings.logoUrl && <img src={settings.logoUrl} alt="logo" className="h-16 w-auto object-contain" />}
      </div>

      <div className="mt-6 flex items-center justify-between">
        <div>
          <div className="text-3xl font-bold tracking-tight">INVOICE</div>
          <div className="text-slate-500">#{sale.invoice}</div>
        </div>
        <div className="text-right">
          <div>Date: {sale.date}</div>
          <div>Status: <span className={sale.status === "Paid" ? "text-emerald-600" : "text-red-600"}>{sale.status || "Unpaid"}</span></div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-6">
        <div><div className="text-slate-500 text-xs">Bill To</div><div className="font-medium">{sale.customer || "Customer"}</div></div>
        <div><div className="text-slate-500 text-xs">From</div><div className="font-medium">{settings.businessName || "Your Business"}</div></div>
      </div>

      <div className="mt-6 overflow-hidden rounded-lg border">
        <table className="w-full">
          <thead className="bg-slate-50">
            <tr><th className="text-left p-3">Item</th><th className="text-right p-3">Qty</th><th className="text-right p-3">Unit Price</th><th className="text-right p-3">Total</th></tr>
          </thead>
          <tbody>
            <tr className="border-t">
              <td className="p-3">{sale.itemName} ({sale.sku})</td>
              <td className="p-3 text-right">{sale.qty}</td>
              <td className="p-3 text-right">{money(sale.unitPrice)}</td>
              <td className="p-3 text-right font-medium">{money(sale.lineTotal)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex items-start justify-between">
        <div className="text-slate-600 max-w-md">{settings.invoiceNotes || "Thank you for your business!"}</div>
        <div className="w-64">
          <div className="flex justify-between py-1"><span>Subtotal</span><span>{money(sale.lineTotal)}</span></div>
          <div className="flex justify-between py-1"><span>Discount</span><span>-{money(Math.max(0, sale.discount))}</span></div>
          <div className="flex justify-between py-1"><span>COGS</span><span>{money(sale.cogs)}</span></div>
          <div className="flex justify-between py-1 font-semibold border-t mt-2 pt-2"><span>Amount Due</span><span>{money(sale.amountDue)}</span></div>
        </div>
      </div>

      <div className="mt-10 text-center text-xs text-slate-400">Generated by Simple POS & Invoice</div>
    </div>
  );
}

function seed(): DB {
  return {
    partners: [{id:uid("p"), name:"Partner A"}, {id:uid("p"), name:"Partner B"}],
    investTxns: [],
    items: [
      {id:uid("i"), sku:"ELEC-001", name:"USB Cable 1m", buy:250, sell:400, qtyOnHand:50},
      {id:uid("i"), sku:"ELEC-002", name:"Charger 18W", buy:850, sell:1300, qtyOnHand:30},
    ],
    sales: [],
    settings: { currency:"Rs", businessName:"Your Business", invoiceNotes:"Thank you for your business!" }
  };
}
