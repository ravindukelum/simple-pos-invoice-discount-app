import React, { useEffect, useMemo, useRef, useState } from "react";
import { Download, Upload, Settings, Receipt, Users, Wallet, Package, Printer, Plus, Trash2, Search, FileDown, LogOut, AlertTriangle, Eye, ChevronDown, ChevronRight, Filter, Calendar, User, FileText, MoreHorizontal } from "lucide-react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { useAuth } from "./middleware/AuthGuard";
import { CentralizedDatabaseService } from "./services/CentralizedDatabaseService";

import { DB, Partner, InvestTxn, Item, Sale, uid, today, GroupedSales, InvoiceReport, ReportItem } from "./types";
import { useInventoryManager } from "./hooks/useInventoryManager";
import { useErrorHandler } from "./hooks/useErrorHandler";
import InventoryAlert from "./components/InventoryAlert";
import StockAdjustmentModal from "./components/StockAdjustmentModal";
import AddItemModal from "./components/AddItemModal";
import AddSaleModal from "./components/AddSaleModal";
import Notification from "./components/Notification";
import BusinessSettings from "./components/BusinessSettings";
import AddInvestmentModal from "./components/AddInvestmentModal";
import UserManagement from "./components/UserManagement";
import AuthScreen from "./AuthScreen";

export default function App() {
  const { user, userProfile, dbService, loading, signOut, canAccessModule, isAdmin, isCashier } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [db, setDb] = useState<DB>(() => ({
    partners: [],
    investTxns: [],
    items: [],
    sales: [],
    settings: { currency: 'Rs', businessName: 'Your Business' }
  }));

  const [tab, setTab] = useState<"summary"|"partners"|"invest"|"items"|"sales"|"invoice"|"settings"|"users">("summary");
  const [selectedSaleId, setSelectedSaleId] = useState<string | null>(null);
  const selectedSale = useMemo(() => (db.sales.length ? db.sales.find(s => s.id === selectedSaleId) || db.sales[0] : null), [db.sales, selectedSaleId]);

  // Prevent autosave during initial load and realtime syncs
  const isSyncingRef = useRef(false);

  // Modal states
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [showStockAdjustmentModal, setShowStockAdjustmentModal] = useState(false);
  const [showAddSaleModal, setShowAddSaleModal] = useState(false);
  const [showAddInvestmentModal, setShowAddInvestmentModal] = useState(false);
  const [showUserManagement, setShowUserManagement] = useState(false);

  // Error handling
  const { error, showError, showSuccess, showWarning, clearError } = useErrorHandler();

  // Update item function for inventory manager with real-time notifications
  const updateItem = (id: string, updates: Partial<Item>) => {
    setDb(d => {
      const updatedItems = d.items.map(item => {
        if (item.id === id) {
          const updatedItem = { ...item, ...updates };
          
          // Show real-time stock alerts
          if (updates.qtyOnHand !== undefined) {
            const lowStockThreshold = d.settings.lowStockThreshold || 10;
            if (updatedItem.qtyOnHand === 0) {
              showWarning(`⚠️ ${updatedItem.name} is now out of stock!`);
            } else if (updatedItem.qtyOnHand <= lowStockThreshold && item.qtyOnHand > lowStockThreshold) {
              showWarning(`📦 ${updatedItem.name} is now low in stock (${updatedItem.qtyOnHand} remaining)`);
            }
          }
          
          return updatedItem;
        }
        return item;
      });
      
      return {
        ...d,
        items: updatedItems
      };
    });
  };

  // Inventory management
  const inventoryManager = useInventoryManager(db.items, updateItem, 10);

  // Export data function
  const exportData = () => {
    try {
      const dataToExport = {
        ...db,
        exportDate: new Date().toISOString(),
        version: '1.0'
      };
      
      const dataStr = JSON.stringify(dataToExport, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `pos-data-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      showSuccess('Data exported successfully!');
    } catch (error) {
      console.error('Export failed:', error);
      showError('Failed to export data');
    }
  };

  // Import data function
  const importData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const importedData = JSON.parse(e.target?.result as string);
        
        // Remove export metadata
        const { exportDate, version, ...cleanData } = importedData;
        
        // Validate imported data using CentralizedDatabaseService
        if (user && dbService) {
          const validation = dbService.validateData(cleanData);
          
          if (validation.isValid) {
            // Save imported data directly to Supabase
            try {
              await dbService.saveData(cleanData);
              showSuccess('Data imported and saved successfully!');
            } catch (saveError) {
              const errorMessage = saveError instanceof Error ? saveError.message : String(saveError);
              console.error('Failed to save imported data:', errorMessage);
              showError('Failed to save imported data to database');
            }
          } else {
            showError(`Invalid data format: ${validation.errors.join(', ')}`);
          }
        } else {
          showError('Please log in to import data');
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error('Import failed:', errorMessage);
        showError('Failed to import data. Please check the file format.');
      }
    };
    
    reader.readAsText(file);
    // Reset the input
    event.target.value = '';
  };

  // Export sales report function
  const exportSalesReport = (period: 'today' | 'week' | 'month') => {
    try {
      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      
      let filteredSales: Sale[] = [];
      let periodLabel = '';
      
      switch (period) {
        case 'today':
          filteredSales = db.sales.filter(sale => sale.date === today);
          periodLabel = 'Today';
          break;
        case 'week':
          const weekStart = new Date(now);
          weekStart.setDate(now.getDate() - now.getDay());
          const weekStartStr = weekStart.toISOString().slice(0, 10);
          filteredSales = db.sales.filter(sale => sale.date >= weekStartStr);
          periodLabel = 'This Week';
          break;
        case 'month':
          const monthStart = today.slice(0, 7); // YYYY-MM
          filteredSales = db.sales.filter(sale => sale.date.startsWith(monthStart));
          periodLabel = 'This Month';
          break;
      }
      
      // Group sales by invoice
      const groupedSales = filteredSales.reduce((acc, sale) => {
        if (!acc[sale.invoice]) {
          acc[sale.invoice] = {
            invoice: sale.invoice,
            date: sale.date,
            customer: sale.customer || 'Walk-in Customer',
            items: [],
            subtotal: 0,
            discount: 0,
            tax: 0,
            total: 0
          };
        }
        
        const item = db.items.find(i => i.sku === sale.sku);
        const lineTotal = (sale.unitPrice || item?.sell || 0) * sale.qty;
        
        acc[sale.invoice].items.push({

          name: item?.name || sale.sku,
          qty: sale.qty,
          unitPrice: sale.unitPrice || item?.sell || 0,

        });
        
        acc[sale.invoice].subtotal += lineTotal;
        acc[sale.invoice].discount += sale.discountAmount || 0;
        acc[sale.invoice].tax += sale.taxAmount || 0;
        acc[sale.invoice].total = acc[sale.invoice].subtotal - acc[sale.invoice].discount + acc[sale.invoice].tax;
        
        return acc;
      }, {} as GroupedSales);
      
      const reportData = Object.values(groupedSales);
      const totalSales = reportData.reduce((sum: number, invoice: InvoiceReport) => sum + invoice.total, 0);
      const totalInvoices = reportData.length;
      
      // Create CSV content
      const csvHeader = 'Invoice,Date,Customer,Items,Subtotal,Discount,Tax,Total\n';
      const csvRows = reportData.map((invoice: InvoiceReport) => {
        const itemsStr = invoice.items.map((item: ReportItem) => `${item.name} (${item.qty}x${db.settings.currency}${item.unitPrice})`).join('; ');
        return `${invoice.invoice},${invoice.date},"${invoice.customer}","${itemsStr}",${invoice.subtotal.toFixed(2)},${invoice.discount.toFixed(2)},${invoice.tax.toFixed(2)},${invoice.total.toFixed(2)}`;
      }).join('\n');
      
      const csvSummary = `\n\nSUMMARY\nPeriod,${periodLabel}\nTotal Invoices,${totalInvoices}\nTotal Sales,${db.settings.currency} ${totalSales.toLocaleString()}\nExported On,${new Date().toLocaleString()}`;
      
      const csvContent = csvHeader + csvRows + csvSummary;
      
      // Download CSV file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `sales-report-${period}-${today}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      showSuccess(`${periodLabel}'s sales report exported successfully! (${totalInvoices} invoices, ${db.settings.currency} ${totalSales.toLocaleString()})`);
    } catch (error) {
      console.error('Export failed:', error);
      showError('Failed to export sales report');
    }
  };



  // Load data from Supabase when user logs in
  useEffect(() => {
    if (!loading) {
      if (user && dbService) {
        dbService.loadData().then((loadedData) => {
          if (loadedData) {
            // Apply role-based filtering for cashiers
            const dataToLoad = isCashier() ? dbService.getFilteredData(loadedData) : loadedData;
            isSyncingRef.current = true;
            setDb(dataToLoad);
            setTimeout(() => { isSyncingRef.current = false; }, 0);
            console.log('Data loaded successfully from Supabase');
          } else {
            console.log('No data found, using empty state');
            isSyncingRef.current = true;
            setDb({
              partners: [],
              investTxns: [],
              items: [],
              sales: [],
              settings: { currency: 'Rs', businessName: 'Your Business' }
            });
            setTimeout(() => { isSyncingRef.current = false; }, 0);
          }
          setIsLoading(false);
        }).catch((error) => {
          const errorMessage = error instanceof Error ? error.message : String(error);
          console.error('Error loading data:', errorMessage);
          showError('Error loading data from database');
          isSyncingRef.current = true;
          setDb({
            partners: [],
            investTxns: [],
            items: [],
            sales: [],
            settings: { currency: 'Rs', businessName: 'Your Business' }
          });
          setTimeout(() => { isSyncingRef.current = false; }, 0);
          setIsLoading(false);
        });
      } else if (!user) {
        // Not logged in, use empty state
        setDb({
          partners: [],
          investTxns: [],
          items: [],
          sales: [],
          settings: { currency: 'Rs', businessName: 'Your Business' }
        });
        setIsLoading(false);
      } else {
        setIsLoading(false);
      }
    }
  }, [user, dbService, loading, isCashier]);

  // Real-time subscriptions for database tables
  useEffect(() => {
    if (!user || !dbService || loading || isLoading) return;

    const supabase = dbService.supabase;
    if (!supabase) return;

    const tables = ['partners', 'invest_txns', 'items', 'sales', 'business_settings'];
    const subscriptions = tables.map(table =>
      supabase
        .channel(`realtime:${table}`)
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table,
          filter: `user_id=eq.${user.id}`
        }, async () => {
          try {
            const freshData = await dbService.loadData();
            if (freshData) {
              isSyncingRef.current = true;
              setDb(isCashier() ? dbService.getFilteredData(freshData) : freshData);
              setTimeout(() => { isSyncingRef.current = false; }, 0);
            }
          } catch (error) {
            console.error(`Error refreshing data for ${table}:`, error);
          }
        })
        .subscribe()
    );

    return () => {
      subscriptions.forEach(sub => sub.unsubscribe());
    };
  }, [user, dbService, loading, isLoading, isCashier]);

  // Set default tab for cashiers after authentication
  useEffect(() => {
    if (!loading && user && isCashier()) {
      setTab('sales');
    }
  }, [loading, user, isCashier]);



  // Save data to Supabase when it changes
  useEffect(() => {
    if (isSyncingRef.current) return; // skip autosave during initial load and realtime syncs
    if (!isLoading && !loading) {
      if (user && dbService) {
        const saveAllData = async () => {
          try {
            await dbService.saveData(db);
            console.log('Data saved successfully to Supabase');
          } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            console.error('Error saving data:', errorMessage);
            showError('Error saving data to database');
          }
        };
        saveAllData();
      }
    }
  }, [db, user, dbService, isLoading, loading]);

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

  // Group sales by invoice for better display
  const groupedSales = useMemo(() => {
    const groups = new Map<string, typeof salesEnriched>();
    salesEnriched.forEach(sale => {
      // Extract the base invoice number without the item suffix
      const baseInvoice = sale.invoice.split('-').slice(0, -1).join('-');
      // Use the base invoice as the key if it has a suffix, otherwise use the full invoice
      const key = sale.invoice.includes('-') && /.*-\d+$/.test(sale.invoice) ? baseInvoice : sale.invoice;
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)!.push(sale);
    });
    return Array.from(groups.entries()).map(([invoice, items]) => {
      const firstItem = items[0];
      const invoiceTotal = items.reduce((sum, item) => sum + item.amountDue, 0);
      const invoiceSubtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
      const invoiceDiscount = items.reduce((sum, item) => sum + item.discount, 0);
      return {
        invoice,
        date: firstItem.date,
        customer: firstItem.customer || 'Walk-in Customer',
        status: firstItem.status,
        items,
        total: invoiceTotal,
        subtotal: invoiceSubtotal,
        discount: invoiceDiscount,
        itemCount: items.length
      };
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [salesEnriched]);

  // Sales page filters
  const [salesFilters, setSalesFilters] = useState({
    search: '',
    status: 'all',
    dateFrom: '',
    dateTo: '',
    customer: ''
  });

  // Filtered grouped sales
  const filteredGroupedSales = useMemo(() => {
    return groupedSales.filter(group => {
      const matchesSearch = !salesFilters.search || 
        group.invoice.toLowerCase().includes(salesFilters.search.toLowerCase()) ||
        group.customer.toLowerCase().includes(salesFilters.search.toLowerCase()) ||
        group.items.some(item => item.itemName.toLowerCase().includes(salesFilters.search.toLowerCase()));
      
      const matchesStatus = salesFilters.status === 'all' || group.status === salesFilters.status;
      
      const matchesDateFrom = !salesFilters.dateFrom || group.date >= salesFilters.dateFrom;
      const matchesDateTo = !salesFilters.dateTo || group.date <= salesFilters.dateTo;
      
      const matchesCustomer = !salesFilters.customer || 
        group.customer.toLowerCase().includes(salesFilters.customer.toLowerCase());
      
      return matchesSearch && matchesStatus && matchesDateFrom && matchesDateTo && matchesCustomer;
    });
  }, [groupedSales, salesFilters]);

  // Pagination for sales
  const [salesPage, setSalesPage] = useState(1);
  const salesPerPage = 10;
  const totalSalesPages = Math.ceil(filteredGroupedSales.length / salesPerPage);
  const paginatedSales = filteredGroupedSales.slice(
    (salesPage - 1) * salesPerPage,
    salesPage * salesPerPage
  );

  // Expanded invoices state
  const [expandedInvoices, setExpandedInvoices] = useState<Set<string>>(new Set());

  const toggleInvoiceExpansion = (invoice: string) => {
    setExpandedInvoices(prev => {
      const newSet = new Set(prev);
      if (newSet.has(invoice)) {
        newSet.delete(invoice);
      } else {
        newSet.add(invoice);
      }
      return newSet;
    });
  };

  const totals = useMemo(() => {
    const totalInvested = db.investTxns.reduce((a,b)=>a+(b.amount||0),0);
    const totalSales = salesEnriched.reduce((a,b)=>a+b.amountDue,0);
    const totalCogs = salesEnriched.reduce((a,b)=>a+b.cogs,0);
    const totalProfit = salesEnriched.reduce((a,b)=>a+b.profit,0);
    const totalDiscount = salesEnriched.reduce((a,b)=>a+b.discount,0);
    return { totalInvested, totalSales, totalCogs, totalProfit, totalDiscount };
  }, [db.investTxns, salesEnriched]);

  // Top-level auth gating to avoid nested spinners
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <div className="text-xl font-semibold text-gray-700">Loading...</div>
          <div className="text-sm text-gray-500 mt-2">Checking authentication status</div>
        </div>
      </div>
    );
  }

  // If not authenticated, show login screen
  if (!user) {
    console.log('User not authenticated, showing AuthScreen');
    return <AuthScreen onAuthenticated={() => console.log('Authentication successful')} />;
  }

  // If user profile is not loaded yet
  if (!userProfile) {
    console.log('User authenticated but profile not loaded yet');
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <div className="text-xl font-semibold text-gray-700">Loading profile...</div>
          <div className="text-sm text-gray-500 mt-2">Please wait while we load your profile</div>
        </div>
      </div>
    );
  }

  if (userProfile.status !== 'active') {
    return (
      <div className="p-4 text-center">
        <h2 className="text-xl font-semibold mb-2 text-red-600">Account Inactive</h2>
        <p className="text-gray-600">Your account is currently {userProfile.status}. Please contact an administrator.</p>
      </div>
    );
  }

  // If data is loading, show loading screen
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <div className="text-xl font-semibold text-gray-700">Loading your data...</div>
          <div className="text-sm text-gray-500 mt-2">Please wait while we fetch your information</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 max-w-6xl print:p-0">
      {error && (
        <Notification
          notification={error}
          onClose={clearError}
        />
      )}
      
      <header className="flex justify-between items-center mb-6 print:hidden">
        <h1 className="text-2xl font-bold">{db.settings.businessName || "Simple POS"}</h1>
        <div className="flex items-center gap-2">
          <div className="text-sm text-gray-600">
            {user?.email || 'Not logged in'}
            {userProfile && (
              <span className="ml-2 px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                {userProfile.role}
              </span>
            )}
          </div>
          
          {/* Export Button */}
          <button 
            onClick={exportData}
            className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900 px-2 py-1 rounded hover:bg-gray-100"
            title="Export Data"
          >
            <Download className="h-4 w-4" /> Export
          </button>
          
          {/* Import Button */}
          <label className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900 px-2 py-1 rounded hover:bg-gray-100 cursor-pointer" title="Import Data">
            <Upload className="h-4 w-4" /> Import
            <input 
              type="file" 
              accept=".json" 
              onChange={importData}
              className="hidden"
            />
          </label>
          
          <button 
            onClick={() => signOut()} 
            className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </header>

      <nav className="flex border-b mb-6 print:hidden">
        {!isCashier() && (
          <button onClick={()=>setTab("summary")} className={`px-4 py-2 ${tab=="summary"?"border-b-2 border-blue-500":""}`.trim()}>Summary</button>
        )}
        {canAccessModule('partners') && (
          <button onClick={()=>setTab("partners")} className={`px-4 py-2 ${tab=="partners"?"border-b-2 border-blue-500":""}`.trim()}>Partners</button>
        )}
        {canAccessModule('investments') && (
          <button onClick={()=>setTab("invest")} className={`px-4 py-2 ${tab=="invest"?"border-b-2 border-blue-500":""}`.trim()}>Investments</button>
        )}
        {canAccessModule('inventory') && (
          <button onClick={()=>setTab("items")} className={`px-4 py-2 ${tab=="items"?"border-b-2 border-blue-500":""}`.trim()}>Items</button>
        )}
        {canAccessModule('sales') && (
          <button onClick={()=>setTab("sales")} className={`px-4 py-2 ${tab=="sales"?"border-b-2 border-blue-500":""}`.trim()}>Sales</button>
        )}
        {canAccessModule('invoice') && (
          <button onClick={()=>setTab("invoice")} className={`px-4 py-2 ${tab=="invoice"?"border-b-2 border-blue-500":""}`.trim()}>Invoice</button>
        )}
        {canAccessModule('settings') && (
          <button onClick={()=>setTab("settings")} className={`px-4 py-2 ${tab=="settings"?"border-b-2 border-blue-500":""}`.trim()}><Settings className="h-4 w-4 inline mr-1"/>Settings</button>
        )}
        {isAdmin() && (
          <button onClick={()=>setTab("users")} className={`px-4 py-2 ${tab=="users"?"border-b-2 border-blue-500":""}`.trim()}><Users className="h-4 w-4 inline mr-1"/>Users</button>
        )}
      </nav>

      {tab === "summary" && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">Business Summary</h2>
            <div className="flex items-center gap-4">
              {/* Export Reports */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => exportSalesReport('today')}
                  className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-green-600 bg-green-50 border border-green-200 rounded-md hover:bg-green-100 focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors"
                  title="Export Today's Sales"
                >
                  <FileDown className="w-4 h-4 mr-1" />
                  Today
                </button>
                <button
                  onClick={() => exportSalesReport('week')}
                  className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                  title="Export This Week's Sales"
                >
                  <FileDown className="w-4 h-4 mr-1" />
                  Week
                </button>
                <button
                  onClick={() => exportSalesReport('month')}
                  className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-purple-600 bg-purple-50 border border-purple-200 rounded-md hover:bg-purple-100 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors"
                  title="Export This Month's Sales"
                >
                  <FileDown className="w-4 h-4 mr-1" />
                  Month
                </button>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span>Live Updates</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            {/* Sales Card - Blue */}
            <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-blue-500 hover:shadow-xl transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center mb-2">
                    <span className="text-2xl mr-2">💰</span>
                    <h3 className="text-sm font-medium text-blue-600 uppercase tracking-wide">Total Sales</h3>
                  </div>
                  <p className="text-3xl font-bold text-blue-900">{db.settings.currency} {totals.totalSales.toLocaleString()}</p>
                  <div className="flex items-center mt-2">
                    <span className="text-sm text-green-600 font-medium">+12%</span>
                    <span className="text-xs text-gray-500 ml-1">vs last week</span>
                  </div>
                  {/* Mini Sales Trend Chart */}
                  <div className="mt-3">
                    <svg className="w-full h-8" viewBox="0 0 100 20">
                      <polyline
                        fill="none"
                        stroke="#3B82F6"
                        strokeWidth="2"
                        points="0,15 20,12 40,8 60,10 80,6 100,4"
                        className="opacity-70"
                      />
                      <circle cx="100" cy="4" r="2" fill="#3B82F6" />
                    </svg>
                    <p className="text-xs text-gray-500 mt-1">7-day trend</p>
                  </div>
                </div>
                <div className="bg-blue-100 p-3 rounded-full">
                  <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Profit Card - Green */}
            <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-green-500 hover:shadow-xl transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center mb-2">
                    <span className="text-2xl mr-2">📈</span>
                    <h3 className="text-sm font-medium text-green-600 uppercase tracking-wide">Total Profit</h3>
                  </div>
                  <p className="text-3xl font-bold text-green-900">{db.settings.currency} {totals.totalProfit.toLocaleString()}</p>
                  <div className="flex items-center mt-2">
                    <span className="text-sm text-green-600 font-medium">+8%</span>
                    <span className="text-xs text-gray-500 ml-1">vs last week</span>
                  </div>
                  {/* Mini Profit Trend Chart */}
                  <div className="mt-3">
                    <svg className="w-full h-8" viewBox="0 0 100 20">
                      <polyline
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="2"
                        points="0,18 20,14 40,12 60,9 80,7 100,5"
                        className="opacity-70"
                      />
                      <circle cx="100" cy="5" r="2" fill="#10B981" />
                    </svg>
                    <p className="text-xs text-gray-500 mt-1">7-day trend</p>
                  </div>
                </div>
                <div className="bg-green-100 p-3 rounded-full">
                  <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Investment Card - Orange */}
            <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-orange-500 hover:shadow-xl transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center mb-2">
                    <span className="text-2xl mr-2">🏦</span>
                    <h3 className="text-sm font-medium text-orange-600 uppercase tracking-wide">Total Investment</h3>
                  </div>
                  <p className="text-3xl font-bold text-orange-900">{db.settings.currency} {totals.totalInvested.toLocaleString()}</p>
                  <div className="flex items-center mt-2">
                    <span className="text-sm text-green-600 font-medium">+5%</span>
                    <span className="text-xs text-gray-500 ml-1">vs last week</span>
                  </div>
                  {/* Mini Investment Trend Chart */}
                  <div className="mt-3">
                    <svg className="w-full h-8" viewBox="0 0 100 20">
                      <polyline
                        fill="none"
                        stroke="#F97316"
                        strokeWidth="2"
                        points="0,16 20,14 40,11 60,13 80,9 100,7"
                        className="opacity-70"
                      />
                      <circle cx="100" cy="7" r="2" fill="#F97316" />
                    </svg>
                    <p className="text-xs text-gray-500 mt-1">7-day trend</p>
                  </div>
                </div>
                <div className="bg-orange-100 p-3 rounded-full">
                  <svg className="w-8 h-8 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-bold">Recent Sales</h3>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <span className="font-medium">{salesEnriched.length}</span>
                <span>Total Sales</span>
                <div className="w-1 h-1 bg-gray-400 rounded-full mx-2"></div>
                <span className="font-medium">{groupedSales.length}</span>
                <span>Invoices</span>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Invoice</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Item</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {salesEnriched.slice(0, 5).map((sale, index) => (
                    <tr key={sale.id} className={`hover:bg-gray-50 transition-colors ${
                      index === 0 ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''
                    }`}>
                      <td className="px-4 py-3">
                        <div className="text-sm font-medium text-gray-900">{sale.date}</div>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => {
                            setSelectedSaleId(sale.id);
                            setTab('invoice');
                          }}
                          className="text-blue-600 hover:text-blue-800 font-medium text-sm underline cursor-pointer transition-colors"
                        >
                          {sale.invoice}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm text-gray-900">
                          {sale.customer || 'Walk-in Customer'}
                        </div>
                        {sale.customerPhone && (
                          <div className="text-xs text-gray-500">{sale.customerPhone}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm text-gray-900">{sale.itemName}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          sale.status === 'Paid' 
                            ? 'bg-green-100 text-green-800' 
                            : sale.status === 'Unpaid'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {sale.status || 'Paid'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm font-medium text-gray-900">
                          {db.settings.currency} {sale.amountDue.toLocaleString()}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {salesEnriched.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                        <div className="flex flex-col items-center">
                          <svg className="w-12 h-12 text-gray-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          <p className="text-sm font-medium">No sales recorded yet</p>
                          <p className="text-xs text-gray-400 mt-1">Start by adding your first sale</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-bold">Inventory Status</h3>
              <div className="flex items-center gap-4 text-sm text-gray-500">
                <div className="flex items-center gap-1">
                  <span className="text-red-500 font-medium">{inventoryManager.getOutOfStockItems().length}</span>
                  <span>Out of Stock</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-yellow-500 font-medium">{inventoryManager.getLowStockItems().length}</span>
                  <span>Low Stock</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-green-500 font-medium">{db.items.filter(item => item.qtyOnHand > (db.settings.lowStockThreshold || 10)).length}</span>
                  <span>In Stock</span>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">SKU</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Item</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Qty On Hand</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Reorder Level</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {db.items.map(item => {
                    const lowStockThreshold = db.settings.lowStockThreshold || 10;
                    const isOutOfStock = item.qtyOnHand === 0;
                    const isLowStock = item.qtyOnHand <= lowStockThreshold && item.qtyOnHand > 0;
                    const reorderLevel = Math.max(lowStockThreshold * 2, 20); // Suggest reorder at 2x threshold or minimum 20
                    
                    return (
                      <tr key={item.id} className={isOutOfStock ? 'bg-red-50' : isLowStock ? 'bg-yellow-50' : ''}>
                        <td className="px-4 py-2">{item.sku}</td>
                        <td className="px-4 py-2">{item.name}</td>
                        <td className="px-4 py-2">
                          <div className="flex items-center gap-2">
                            <span className={`${
                              isOutOfStock ? 'text-red-600 font-medium' : 
                              isLowStock ? 'text-yellow-600 font-medium' : 
                              'text-gray-900'
                            }`}>
                              {item.qtyOnHand}
                            </span>
                            {isOutOfStock && (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                Out of Stock
                              </span>
                            )}
                            {isLowStock && (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                Low Stock
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-2">
                          <span className={`${
                            item.qtyOnHand <= reorderLevel ? 'text-orange-600 font-medium' : 'text-gray-600'
                          }`}>
                            {reorderLevel}
                          </span>
                        </td>
                        <td className="px-4 py-2">{db.settings.currency} {(item.buy * item.qtyOnHand).toLocaleString()}</td>
                      </tr>
                    );
                  })}
                  {db.items.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-2 text-center text-gray-500">No items in inventory</td>
                    </tr>
                  )}
                </tbody>
                <tfoot className="bg-gray-50">
                  <tr>
                    <td colSpan={4} className="px-4 py-3 text-right font-medium text-gray-900">
                      Total Inventory Value:
                    </td>
                    <td className="px-4 py-3 font-bold text-gray-900">
                      {db.settings.currency} {db.items.reduce((total, item) => total + (item.buy * item.qtyOnHand), 0).toLocaleString()}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "partners" && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Partners</h2>
            <button onClick={()=>{
              const name = prompt("Partner name?");
              if (name) setDb(d=>({...d, partners:[...d.partners, {id:uid("p"), name}]}));
            }} className="inline-flex items-center gap-2 rounded-md bg-blue-600 text-white px-3 py-2"><Plus className="h-4 w-4"/>Add Partner</button>
          </div>

          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Total Investment</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {db.partners.map(partner => {
                  const totalInvested = db.investTxns.filter(t=>t.partnerId===partner.id).reduce((a,b)=>a+b.amount,0);
                  return (
                    <tr key={partner.id}>
                      <td className="px-4 py-2">{partner.name}</td>
                      <td className="px-4 py-2">{db.settings.currency} {totalInvested.toLocaleString()}</td>
                      <td className="px-4 py-2">
                        <button onClick={()=>{
                          const name = prompt("New name?", partner.name);
                          if (name) setDb(d=>({...d, partners:d.partners.map(p=>p.id===partner.id?{...p,name}:p)}));
                        }} className="text-blue-600 hover:text-blue-800 mr-2">Edit</button>
                        <button onClick={()=>{
                          if (confirm(`Delete ${partner.name}?`)) {
                            setDb(d=>({
                              ...d, 
                              partners: d.partners.filter(p=>p.id!==partner.id),
                              investTxns: d.investTxns.filter(t=>t.partnerId!==partner.id)
                            }));
                          }
                        }} className="text-red-600 hover:text-red-800">Delete</button>
                      </td>
                    </tr>
                  );
                })}
                {db.partners.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-2 text-center text-gray-500">No partners added yet</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "invest" && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Investments</h2>
            <button onClick={()=>{
              if (db.partners.length === 0) {
                alert("Please add partners first");
                return;
              }
              setShowAddInvestmentModal(true);
            }} className="inline-flex items-center gap-2 rounded-md bg-blue-600 text-white px-3 py-2"><Plus className="h-4 w-4"/>Add Investment</button>
          </div>

          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Partner</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Note</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {db.investTxns.map(txn => {
                  const partner = db.partners.find(p=>p.id===txn.partnerId);
                  return (
                    <tr key={txn.id}>
                      <td className="px-4 py-2">{txn.date}</td>
                      <td className="px-4 py-2">{partner?.name || "Unknown"}</td>
                      <td className="px-4 py-2">{db.settings.currency} {txn.amount.toLocaleString()}</td>
                      <td className="px-4 py-2">{txn.note || "-"}</td>
                      <td className="px-4 py-2">
                        <button onClick={()=>{
                          if (confirm(`Delete this transaction of ${db.settings.currency} ${txn.amount}?`)) {
                            setDb(d=>({
                              ...d, 
                              investTxns: d.investTxns.filter(t=>t.id!==txn.id)
                            }));
                          }
                        }} className="text-red-600 hover:text-red-800">Delete</button>
                      </td>
                    </tr>
                  );
                })}
                {db.investTxns.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-2 text-center text-gray-500">No investments recorded yet</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "items" && (
        <div>
          <InventoryAlert items={db.items} lowStockThreshold={10} />
          
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Items</h2>
            <div className="flex gap-2">
              <button 
                onClick={() => setShowStockAdjustmentModal(true)}
                className="inline-flex items-center gap-2 rounded-md bg-orange-600 text-white px-3 py-2"
              >
                <Package className="h-4 w-4"/>Adjust Stock
              </button>
              <button 
                onClick={() => setShowAddItemModal(true)}
                className="inline-flex items-center gap-2 rounded-md bg-blue-600 text-white px-3 py-2"
              >
                <Plus className="h-4 w-4"/>Add Item
              </button>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">SKU</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Buy</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Sell</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Margin</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Qty</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {db.items.map(item => {
                  const margin = item.sell - item.buy;
                  const marginPct = (margin / item.buy * 100).toFixed(1);
                  const isOutOfStock = item.qtyOnHand === 0;
                  const isLowStock = item.qtyOnHand <= 10 && item.qtyOnHand > 0;
                  
                  return (
                    <tr key={item.id} className={isOutOfStock ? 'bg-red-50' : isLowStock ? 'bg-yellow-50' : ''}>
                      <td className="px-4 py-2">{item.sku}</td>
                      <td className="px-4 py-2">{item.name}</td>
                      <td className="px-4 py-2">{db.settings.currency} {item.buy.toLocaleString()}</td>
                      <td className="px-4 py-2">{db.settings.currency} {item.sell.toLocaleString()}</td>
                      <td className="px-4 py-2">{db.settings.currency} {margin.toLocaleString()} ({marginPct}%)</td>
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-2">
                          <span className={`${
                            isOutOfStock ? 'text-red-600 font-medium' : 
                            isLowStock ? 'text-yellow-600 font-medium' : 
                            'text-gray-900'
                          }`}>
                            {item.qtyOnHand}
                          </span>
                          {isOutOfStock && <AlertTriangle className="h-4 w-4 text-red-500" />}
                          {isLowStock && <AlertTriangle className="h-4 w-4 text-yellow-500" />}
                        </div>
                      </td>
                      <td className="px-4 py-2">
                        <button onClick={()=>{
                          if (confirm(`Delete ${item.name}?`)) {
                            setDb(d=>({
                              ...d, 
                              items: d.items.filter(i=>i.id!==item.id)
                            }));
                          }
                        }} className="text-red-600 hover:text-red-800">Delete</button>
                      </td>
                    </tr>
                  );
                })}
                {db.items.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-2 text-center text-gray-500">No items added yet</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "sales" && (
        <div>
          {/* Header with Add Sale and Export buttons */}
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Sales Management</h2>
              <p className="text-sm text-gray-600 mt-1">Manage and track all your sales transactions</p>
            </div>
            <div className="flex gap-3">
              <button 
                onClick={() => {
                  const csvContent = "data:text/csv;charset=utf-8," + 
                    "Date,Invoice,Customer,Items,Total,Status\n" +
                    filteredGroupedSales.map(group => 
                      `${group.date},${group.invoice},"${group.customer}",${group.itemCount},${group.total.toFixed(2)},${group.status}`
                    ).join("\n");
                  const encodedUri = encodeURI(csvContent);
                  const link = document.createElement("a");
                  link.setAttribute("href", encodedUri);
                  link.setAttribute("download", `sales-export-${new Date().toISOString().slice(0, 10)}.csv`);
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                }}
                className="inline-flex items-center gap-2 rounded-md bg-green-600 text-white px-4 py-2 hover:bg-green-700 transition-colors"
              >
                <FileDown className="h-4 w-4"/>Export CSV
              </button>
              <button 
                onClick={() => setShowAddSaleModal(true)}
                className="inline-flex items-center gap-2 rounded-md bg-blue-600 text-white px-4 py-2 hover:bg-blue-700 transition-colors"
              >
                <Plus className="h-4 w-4"/>Add Sale
              </button>
            </div>
          </div>

          {/* Filters Section */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
            <div className="flex items-center gap-2 mb-4">
              <Filter className="h-5 w-5 text-gray-500" />
              <h3 className="font-semibold text-gray-900">Filters & Search</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <Search className="h-4 w-4 inline mr-1" />Search
                </label>
                <input
                  type="text"
                  placeholder="Invoice, customer, or item..."
                  value={salesFilters.search}
                  onChange={(e) => setSalesFilters(prev => ({ ...prev, search: e.target.value }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <User className="h-4 w-4 inline mr-1" />Status
                </label>
                <select
                  value={salesFilters.status}
                  onChange={(e) => setSalesFilters(prev => ({ ...prev, status: e.target.value }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
                >
                  <option value="all">All Status</option>
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <Calendar className="h-4 w-4 inline mr-1" />From Date
                </label>
                <input
                  type="date"
                  value={salesFilters.dateFrom}
                  onChange={(e) => setSalesFilters(prev => ({ ...prev, dateFrom: e.target.value }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <Calendar className="h-4 w-4 inline mr-1" />To Date
                </label>
                <input
                  type="date"
                  value={salesFilters.dateTo}
                  onChange={(e) => setSalesFilters(prev => ({ ...prev, dateTo: e.target.value }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <User className="h-4 w-4 inline mr-1" />Customer
                </label>
                <input
                  type="text"
                  placeholder="Customer name..."
                  value={salesFilters.customer}
                  onChange={(e) => setSalesFilters(prev => ({ ...prev, customer: e.target.value }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
                />
              </div>
            </div>
            {(salesFilters.search || salesFilters.status !== 'all' || salesFilters.dateFrom || salesFilters.dateTo || salesFilters.customer) && (
              <div className="mt-4 flex items-center justify-between">
                <span className="text-sm text-gray-600">
                  Showing {filteredGroupedSales.length} of {groupedSales.length} invoices
                </span>
                <button
                  onClick={() => setSalesFilters({ search: '', status: 'all', dateFrom: '', dateTo: '', customer: '' })}
                  className="text-sm text-blue-600 hover:text-blue-800"
                >
                  Clear all filters
                </button>
              </div>
            )}
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Invoices</p>
                  <p className="text-2xl font-bold text-gray-900">{filteredGroupedSales.length}</p>
                </div>
                <FileText className="h-8 w-8 text-blue-500" />
              </div>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Sales</p>
                  <p className="text-2xl font-bold text-green-600">
                    {db.settings.currency} {filteredGroupedSales.reduce((sum, group) => sum + group.total, 0).toLocaleString()}
                  </p>
                </div>
                <Receipt className="h-8 w-8 text-green-500" />
              </div>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Paid Invoices</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {filteredGroupedSales.filter(g => g.status === 'Paid').length}
                  </p>
                </div>
                <Package className="h-8 w-8 text-blue-500" />
              </div>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Pending Amount</p>
                  <p className="text-2xl font-bold text-yellow-600">
                    {db.settings.currency} {filteredGroupedSales.filter(g => g.status !== 'Paid').reduce((sum, group) => sum + group.total, 0).toLocaleString()}
                  </p>
                </div>
                <AlertTriangle className="h-8 w-8 text-yellow-500" />
              </div>
            </div>
          </div>

          {/* Sales Table */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Invoice Details</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Customer</th>
                    <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">Items</th>
                    <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">Subtotal</th>
                    <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">Discount</th>
                    <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">Total</th>
                    <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {paginatedSales.map((group, groupIndex) => (
                    <React.Fragment key={group.invoice}>
                      <tr className={`hover:bg-gray-50 transition-colors ${groupIndex % 2 === 0 ? 'bg-white' : 'bg-gray-25'}`}>
                        <td className="px-6 py-4">
                          <div className="flex items-center">
                            <button
                              onClick={() => toggleInvoiceExpansion(group.invoice)}
                              className="mr-3 p-1 hover:bg-gray-200 rounded transition-colors"
                            >
                              {expandedInvoices.has(group.invoice) ? 
                                <ChevronDown className="h-4 w-4 text-gray-500" /> : 
                                <ChevronRight className="h-4 w-4 text-gray-500" />
                              }
                            </button>
                            <div>
                              <div className="text-sm font-semibold text-gray-900">{group.invoice}</div>
                              <div className="text-sm text-gray-500">{group.date}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm font-medium text-gray-900">{group.customer}</div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {group.itemCount} item{group.itemCount !== 1 ? 's' : ''}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right text-sm font-medium text-gray-900">
                          {db.settings.currency} {group.subtotal.toLocaleString()}
                        </td>
                        <td className="px-6 py-4 text-right text-sm text-red-600">
                          {group.discount > 0 ? `-${db.settings.currency} ${group.discount.toLocaleString()}` : '-'}
                        </td>
                        <td className="px-6 py-4 text-right text-sm font-bold text-gray-900">
                          {db.settings.currency} {group.total.toLocaleString()}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            group.status === "Paid" 
                              ? "bg-green-100 text-green-800" 
                              : group.status === "Unpaid"
                              ? "bg-red-100 text-red-800"
                              : "bg-gray-100 text-gray-800"
                          }`}>
                            {group.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center space-x-2">
                            <button 
                              onClick={() => {
                                setSelectedSaleId(group.items[0].id);
                                setTab("invoice");
                              }}
                              className="inline-flex items-center p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-md transition-colors"
                              title="View Invoice"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => {
                                if (confirm(`Delete invoice ${group.invoice} with ${group.itemCount} item(s)?`)) {
                                  setDb(d => ({
                                    ...d, 
                                    sales: d.sales.filter(s => s.invoice !== group.invoice),
                                    items: d.items.map(item => {
                                      const returnQty = group.items
                                        .filter(sale => sale.sku === item.sku)
                                        .reduce((sum, sale) => sum + sale.qty, 0);
                                      return returnQty > 0 ? 
                                        { ...item, qtyOnHand: item.qtyOnHand + returnQty } : 
                                        item;
                                    })
                                  }));
                                }
                              }}
                              className="inline-flex items-center p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-md transition-colors"
                              title="Delete Invoice"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                      {expandedInvoices.has(group.invoice) && (
                        <tr>
                          <td colSpan={8} className="px-6 py-4 bg-gray-50">
                            <div className="space-y-2">
                              <h4 className="text-sm font-semibold text-gray-700 mb-3">Invoice Items:</h4>
                              {group.items.map((item, itemIndex) => (
                                <div key={item.id} className="flex items-center justify-between py-2 px-4 bg-white rounded border">
                                  <div className="flex-1">
                                    <span className="text-sm font-medium text-gray-900">{item.itemName}</span>
                                    <span className="text-sm text-gray-500 ml-2">({item.sku})</span>
                                  </div>
                                  <div className="flex items-center space-x-6 text-sm">
                                    <span className="text-gray-600">Qty: <span className="font-medium">{item.qty}</span></span>
                                    <span className="text-gray-600">Price: <span className="font-medium">{db.settings.currency} {item.unitPrice.toLocaleString()}</span></span>
                                    {item.discount > 0 && (
                                      <span className="text-red-600">Discount: <span className="font-medium">-{db.settings.currency} {item.discount.toLocaleString()}</span></span>
                                    )}
                                    <span className="text-gray-900 font-semibold">Total: {db.settings.currency} {item.amountDue.toLocaleString()}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                  {paginatedSales.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center">
                          <FileText className="h-12 w-12 text-gray-400 mb-4" />
                          <h3 className="text-lg font-medium text-gray-900 mb-2">No sales found</h3>
                          <p className="text-gray-500 mb-4">Get started by creating your first sale.</p>
                          <button 
                            onClick={() => setShowAddSaleModal(true)}
                            className="inline-flex items-center gap-2 rounded-md bg-blue-600 text-white px-4 py-2 hover:bg-blue-700 transition-colors"
                          >
                            <Plus className="h-4 w-4"/>Add Sale
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalSalesPages > 1 && (
              <div className="bg-white px-6 py-3 border-t border-gray-200 flex items-center justify-between">
                <div className="flex-1 flex justify-between sm:hidden">
                  <button
                    onClick={() => setSalesPage(prev => Math.max(1, prev - 1))}
                    disabled={salesPage === 1}
                    className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setSalesPage(prev => Math.min(totalSalesPages, prev + 1))}
                    disabled={salesPage === totalSalesPages}
                    className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
                <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm text-gray-700">
                      Showing <span className="font-medium">{(salesPage - 1) * salesPerPage + 1}</span> to{' '}
                      <span className="font-medium">{Math.min(salesPage * salesPerPage, filteredGroupedSales.length)}</span> of{' '}
                      <span className="font-medium">{filteredGroupedSales.length}</span> results
                    </p>
                  </div>
                  <div>
                    <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                      <button
                        onClick={() => setSalesPage(prev => Math.max(1, prev - 1))}
                        disabled={salesPage === 1}
                        className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Previous
                      </button>
                      {Array.from({ length: Math.min(5, totalSalesPages) }, (_, i) => {
                        const pageNum = i + 1;
                        return (
                          <button
                            key={pageNum}
                            onClick={() => setSalesPage(pageNum)}
                            className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                              salesPage === pageNum
                                ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                                : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                      <button
                        onClick={() => setSalesPage(prev => Math.min(totalSalesPages, prev + 1))}
                        disabled={salesPage === totalSalesPages}
                        className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Next
                      </button>
                    </nav>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Grand Total Summary */}
          <div className="mt-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200 p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center">
                <p className="text-sm font-medium text-blue-600">Today's Sales</p>
                <p className="text-2xl font-bold text-blue-900">
                  {db.settings.currency} {filteredGroupedSales
                    .filter(g => g.date === today())
                    .reduce((sum, group) => sum + group.total, 0)
                    .toLocaleString()}
                </p>
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-blue-600">This Month's Sales</p>
                <p className="text-2xl font-bold text-blue-900">
                  {db.settings.currency} {filteredGroupedSales
                    .filter(g => g.date.startsWith(today().slice(0, 7)))
                    .reduce((sum, group) => sum + group.total, 0)
                    .toLocaleString()}
                </p>
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-blue-600">Total Sales</p>
                <p className="text-2xl font-bold text-blue-900">
                  {db.settings.currency} {filteredGroupedSales
                    .reduce((sum, group) => sum + group.total, 0)
                    .toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "invoice" && selectedSale && (
        (() => {
          const invoiceSales = db.sales.filter(s => s.invoice === selectedSale.invoice);
          const getUnitPrice = (s: Sale) => (s.unitPrice ?? itemBySku[s.sku]?.sell ?? 0);
          const lineAmount = (s: Sale) => (s.qty || 0) * getUnitPrice(s);
          const subtotal = invoiceSales.reduce((sum, s) => sum + lineAmount(s), 0);
          const discountTotal = invoiceSales.reduce((sum, s) => sum + (s.discountAmount || 0), 0);
          const subtotalAfterDiscount = Math.max(0, subtotal - discountTotal);
          const taxRate = db.settings.taxRate || 0;
          const taxAmount = (subtotalAfterDiscount * taxRate) / 100;
          
          // Calculate shipping: use individual shipping amounts or apply default shipping logic
          const individualShipping = invoiceSales.reduce((sum, s) => sum + (s.shippingAmount || 0), 0);
          const defaultShippingRate = db.settings.defaultShippingRate || 0;
          const freeShippingThreshold = db.settings.freeShippingThreshold || 0;
          
          let shippingTotal = individualShipping;
          if (individualShipping === 0 && defaultShippingRate > 0) {
            // Apply default shipping if no individual shipping set and subtotal is below free shipping threshold
            shippingTotal = (freeShippingThreshold > 0 && subtotalAfterDiscount >= freeShippingThreshold) ? 0 : defaultShippingRate;
          }
          
          const total = subtotalAfterDiscount + taxAmount + shippingTotal;

          return (
            <div>
              <div className="flex justify-between items-center mb-4 print:hidden">
                <h2 className="text-xl font-bold">Invoice #{selectedSale.invoice}</h2>
                <div className="flex gap-2">
                  <button onClick={()=>window.print()} className="inline-flex items-center gap-2 rounded-md bg-slate-900 text-white px-3 py-2"><Printer className="h-4 w-4"/>Print</button>
                  <button onClick={async ()=>{
                    const element = document.getElementById('invoice');
                    if (!element) return;
                    const canvas = await html2canvas(element);
                    const imgData = canvas.toDataURL('image/png');
                    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
                    const imgProps= pdf.getImageProperties(imgData);
                    const pdfWidth = pdf.internal.pageSize.getWidth();
                    const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
                    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
                    pdf.save(`invoice-${selectedSale.invoice}.pdf`);
                  }} className="inline-flex items-center gap-2 rounded-md bg-blue-600 text-white px-3 py-2"><FileDown className="h-4 w-4"/>Save PDF</button>
                </div>
              </div>

              <div id="invoice" className="bg-white p-8 rounded-lg shadow">
                {/* Enhanced Header with Better Branding */}
                <div className="flex justify-between items-start mb-8 pb-6 border-b-2 border-gray-200">
                  <div className="flex items-start gap-6">
                    {db.settings.logoUrl && (
                      <img src={db.settings.logoUrl} alt="Business Logo" className="w-20 h-20 object-contain" />
                    )}
                    <div className="space-y-2">
                      <h1 className="text-3xl font-bold text-gray-900">{db.settings.businessName || "Your Business"}</h1>
                      {db.settings.businessAddress && (
                        <div className="text-gray-600 leading-relaxed">
                          <p>{db.settings.businessAddress}</p>
                        </div>
                      )}
                      <div className="grid grid-cols-1 gap-1 text-sm text-gray-600">
                        {db.settings.phone && <p><span className="font-medium">Phone:</span> {db.settings.phone}</p>}
                        {db.settings.email && <p><span className="font-medium">Email:</span> {db.settings.email}</p>}
                        {db.settings.website && <p><span className="font-medium">Website:</span> {db.settings.website}</p>}
                        {db.settings.taxNumber && <p><span className="font-medium">Tax No:</span> {db.settings.taxNumber}</p>}
                      </div>
                    </div>
                  </div>
                  
                  {/* Enhanced Invoice Details Box */}
                  <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4 min-w-[280px]">
                    <h2 className="text-2xl font-bold text-blue-900 mb-3 tracking-wide">INVOICE</h2>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm font-medium text-gray-700">Invoice #:</span>
                        <span className="font-bold text-gray-900">{selectedSale.invoice}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm font-medium text-gray-700">Date:</span>
                        <span className="font-medium text-gray-900">{selectedSale.date}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm font-medium text-gray-700">Due Date:</span>
                        <span className="font-medium text-gray-900">
                          {(() => {
                            const dueDate = new Date(selectedSale.date);
                            dueDate.setDate(dueDate.getDate() + 30); // Default 30 days
                            return dueDate.toISOString().split('T')[0];
                          })()}
                        </span>
                      </div>
                      {selectedSale.paymentMethod && (
                        <div className="flex justify-between">
                          <span className="text-sm font-medium text-gray-700">Payment:</span>
                          <span className="font-medium text-gray-900">{selectedSale.paymentMethod}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Enhanced Bill To Section */}
                <div className="mb-8">
                  <h3 className="text-lg font-bold mb-3 text-gray-800">Bill To:</h3>
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-5">
                    <div className="space-y-2">
                      <div>
                        <span className="text-sm font-medium text-gray-600">Name:</span>
                        <p className="font-semibold text-gray-900 text-lg">{selectedSale.customer || "Walk-in Customer"}</p>
                      </div>
                      
                      {selectedSale.customerAddress && (
                        <div>
                          <span className="text-sm font-medium text-gray-600">Address:</span>
                          <p className="text-gray-700">{selectedSale.customerAddress}</p>
                        </div>
                      )}
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                        {selectedSale.customerPhone && (
                          <div>
                            <span className="text-sm font-medium text-gray-600">Phone:</span>
                            <p className="text-gray-700 font-medium">{selectedSale.customerPhone}</p>
                          </div>
                        )}
                        {selectedSale.customerEmail && (
                          <div>
                            <span className="text-sm font-medium text-gray-600">Email:</span>
                            <p className="text-gray-700 font-medium">{selectedSale.customerEmail}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Enhanced Items Table */}
                <div className="mb-8">
                  <div className="overflow-hidden rounded-lg border border-gray-200">
                    <table className="w-full">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="py-4 px-4 text-left font-semibold text-gray-800 border-b border-gray-200">Item</th>
                          <th className="py-4 px-4 text-right font-semibold text-gray-800 border-b border-gray-200">Qty</th>
                          <th className="py-4 px-4 text-right font-semibold text-gray-800 border-b border-gray-200">Unit Price</th>
                          <th className="py-4 px-4 text-right font-semibold text-gray-800 border-b border-gray-200">Amount</th>
                          <th className="py-4 px-4 text-right font-semibold text-gray-800 border-b border-gray-200">Discount</th>
                          {(taxRate > 0 && taxAmount > 0) && (
                            <th className="py-4 px-4 text-right font-semibold text-gray-800 border-b border-gray-200">Tax</th>
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {invoiceSales.map((s, index) => {
                          const itemTaxAmount = taxRate > 0 ? (lineAmount(s) * taxRate) / 100 : 0;
                          return (
                            <tr key={s.id} className={`${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-blue-50 transition-colors`}>
                              <td className="py-3 px-4 border-b border-gray-100">
                                <div>
                                  <p className="font-medium text-gray-900">{itemBySku[s.sku]?.name || s.sku}</p>
                                  <p className="text-sm text-gray-500">SKU: {s.sku}</p>
                                </div>
                              </td>
                              <td className="py-3 px-4 text-right font-medium text-gray-900 border-b border-gray-100">{s.qty.toLocaleString()}</td>
                              <td className="py-3 px-4 text-right font-medium text-gray-900 border-b border-gray-100">{db.settings.currency} {getUnitPrice(s).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                              <td className="py-3 px-4 text-right font-semibold text-gray-900 border-b border-gray-100">{db.settings.currency} {lineAmount(s).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                              <td className="py-3 px-4 text-right font-medium text-red-600 border-b border-gray-100">
                                {(s.discountAmount || 0) > 0 ? `-${db.settings.currency} ${(s.discountAmount || 0).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}` : '-'}
                              </td>
                              {(taxRate > 0 && taxAmount > 0) && (
                                <td className="py-3 px-4 text-right font-medium text-gray-900 border-b border-gray-100">{db.settings.currency} {itemTaxAmount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Enhanced Totals Section */}
                <div className="mb-8">
                  <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
                    <div className="space-y-3">
                      <div className="flex justify-between items-center py-2 border-b border-gray-200">
                        <span className="text-gray-700 font-medium">Subtotal:</span>
                        <span className="font-semibold text-gray-900">{db.settings.currency} {subtotal.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                      </div>
                      
                      {discountTotal > 0 && (
                        <div className="flex justify-between items-center py-2 border-b border-gray-200">
                          <span className="text-gray-700 font-medium">Total Discounts:</span>
                          <span className="font-semibold text-red-600">-{db.settings.currency} {discountTotal.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                        </div>
                      )}
                      
                      {taxRate > 0 && taxAmount > 0 && (
                        <div className="flex justify-between items-center py-2 border-b border-gray-200">
                          <span className="text-gray-700 font-medium">{db.settings.taxLabel || 'Tax'} ({taxRate}%):</span>
                          <span className="font-semibold text-gray-900">{db.settings.currency} {taxAmount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                        </div>
                      )}
                      
                      {shippingTotal > 0 && (
                        <div className="flex justify-between items-center py-2 border-b border-gray-200">
                          <span className="text-gray-700 font-medium">{db.settings.shippingLabel || 'Shipping'}:</span>
                          <span className="font-semibold text-gray-900">{db.settings.currency} {shippingTotal.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                        </div>
                      )}
                      
                      <div className="flex justify-between items-center py-4 mt-4 bg-blue-600 text-white rounded-lg px-4">
                        <span className="text-xl font-bold">GRAND TOTAL:</span>
                        <span className="text-2xl font-bold">{db.settings.currency} {total.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {discountTotal > 0 && (
                  <div className="mb-8">
                    <h3 className="text-lg font-bold mb-2">Discounts (per line)</h3>
                    <div className="space-y-3">
                      {invoiceSales.map(s => {
                      const currentType = s.discountType || 'fixed';
                      const currentValue = s.discountValue ?? 0;
                      return (
                        <div key={`disc-${s.id}`} className="grid grid-cols-12 items-end gap-3">
                          <div className="col-span-4">
                            <div className="text-sm text-gray-600">{itemBySku[s.sku]?.name || s.sku}</div>
                            <div className="text-xs text-gray-400">Qty {s.qty} × {db.settings.currency} {getUnitPrice(s).toLocaleString()}</div>
                          </div>
                          <div className="col-span-4">
                            <label className="block text-sm mb-1">Discount Type</label>
                            <select className="rounded-md border px-2 py-2 w-full"
                              value={currentType}
                              onChange={(e)=>{
                                const discountType = e.target.value as 'fixed' | 'percentage';
                                const discountValueRaw = s.discountValue ?? 0;
                                const lt = lineAmount(s);
                                const isPercent = discountType === 'percentage';
                                const dv = isPercent ? Math.max(0, Math.min(100, discountValueRaw)) : Math.max(0, discountValueRaw);
                                const discountAmount = isPercent ? (lt * dv) / 100 : Math.min(lt, dv);
                                setDb(d=>({...d, sales: d.sales.map(x=>x.id===s.id?{...x, discountType, discountValue: dv, discountAmount}:x)}));
                              }}>
                              <option value="fixed">Fixed Amount</option>
                              <option value="percentage">Percentage</option>
                            </select>
                          </div>
                          <div className="col-span-4">
                            <label className="block text-sm mb-1">{(s.discountType||'fixed') === 'percentage' ? 'Discount (%)' : `Discount (${db.settings.currency})`}</label>
                            <input type="number" min={0} max={(s.discountType||'fixed') === 'percentage' ? 100 : undefined} className="rounded-md border px-2 py-2 w-full" value={currentValue}
                              onChange={(e)=>{
                                const raw = Number(e.target.value);
                                const isPercent = (s.discountType||'fixed') === 'percentage';
                                const lt = lineAmount(s);
                                const discountValue = Math.max(0, isPercent ? Math.min(100, raw) : Math.min(lt, raw));
                                const discountAmount = isPercent ? (lt * discountValue) / 100 : discountValue;
                                setDb(d=>({...d, sales: d.sales.map(x=>x.id===s.id?{...x, discountValue, discountAmount}:x)}));
                              }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                )}

                {/* Enhanced Payment Information Section */}
                <div className="border-t pt-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    {/* Payment Information */}
                    <div className="bg-white p-4 rounded-lg border border-gray-200">
                      <h4 className="font-bold text-gray-800 mb-3 text-lg">Payment Information</h4>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-gray-600 font-medium">Status:</span>
                          <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                            selectedSale.status === "Paid" 
                              ? "bg-green-100 text-green-800" 
                              : selectedSale.status === "Unpaid"
                              ? "bg-red-100 text-red-800"
                              : "bg-yellow-100 text-yellow-800"
                          }`}>
                            {selectedSale.status}
                          </span>
                        </div>
                        {selectedSale.paymentMethod && (
                          <div className="flex items-center justify-between">
                            <span className="text-gray-600 font-medium">Method:</span>
                            <span className="font-semibold text-gray-900">{selectedSale.paymentMethod}</span>
                          </div>
                        )}
                        {selectedSale.paymentReference && (
                          <div className="flex items-center justify-between">
                            <span className="text-gray-600 font-medium">Reference:</span>
                            <span className="font-semibold text-gray-900">{selectedSale.paymentReference}</span>
                          </div>
                        )}
                        {db.settings.defaultPaymentTerms && (
                          <div className="mt-3 pt-3 border-t border-gray-100">
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">Terms:</span> {db.settings.defaultPaymentTerms}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {/* Bank Details (for unpaid invoices) */}
                    {selectedSale.status === "Unpaid" && (db.settings.bankDetails || db.settings.upiId) && (
                      <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                        <h4 className="font-bold text-blue-800 mb-3 text-lg">Payment Details</h4>
                        <div className="space-y-2">
                          {db.settings.bankDetails && (
                            <div className="bg-white p-3 rounded border">
                              <p className="text-sm text-gray-700 whitespace-pre-line">{db.settings.bankDetails}</p>
                            </div>
                          )}
                          {db.settings.upiId && (
                            <div className="bg-white p-3 rounded border">
                              <p className="text-sm text-gray-700">
                                <span className="font-medium">UPI ID:</span> {db.settings.upiId}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                   
                  {/* Enhanced Thank You Message */}
                  <div className="text-center my-6">
                    <p className="text-lg italic text-gray-700 font-medium">
                      {db.settings.invoiceNotes || "Thank you for your business!"}
                    </p>
                  </div>
                   
                   {/* Return Policy */}
                   {db.settings.returnPolicy && (
                     <div className="mt-6 pt-4 border-t border-gray-300">
                       <h4 className="font-bold text-gray-800 mb-3">Return Policy</h4>
                       <div className="bg-gray-50 p-4 rounded-lg border">
                         <p className="text-sm text-gray-700 leading-relaxed">{db.settings.returnPolicy}</p>
                       </div>
                     </div>
                   )}
                   
                   {/* Enhanced Footer Section */}
                   <div className="mt-8 pt-6 border-t-2 border-gray-300">
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                       {/* Contact Information */}
                       <div className="space-y-2">
                         <h5 className="font-bold text-gray-800 text-sm uppercase tracking-wide">Contact Us</h5>
                         <div className="text-sm text-gray-600 space-y-1">
                           {db.settings.businessName && <p className="font-medium">{db.settings.businessName}</p>}
                           {db.settings.businessAddress && <p>{db.settings.businessAddress}</p>}
                           {db.settings.phone && <p>📞 {db.settings.phone}</p>}
                           {db.settings.email && <p>✉️ {db.settings.email}</p>}
                            {db.settings.website && <p>🌐 {db.settings.website}</p>}
                         </div>
                       </div>
                       
                       {/* Footer Text */}
                       <div className="space-y-2">
                         {db.settings.footerText && (
                           <div>
                             <h5 className="font-bold text-gray-800 text-sm uppercase tracking-wide">Additional Information</h5>
                             <p className="text-sm text-gray-600 leading-relaxed">{db.settings.footerText}</p>
                           </div>
                         )}
                       </div>
                       
                       {/* Signature Section */}
                       <div className="text-right space-y-4">
                         {db.settings.signatureText && (
                           <div>
                             <div className="border-b-2 border-gray-400 w-48 ml-auto mb-3"></div>
                             <p className="text-sm text-gray-700 font-medium">{db.settings.signatureText}</p>
                             <p className="text-xs text-gray-500 mt-1">Authorized Signature</p>
                           </div>
                         )}
                         
                         {/* Invoice Generation Info */}
                         <div className="text-xs text-gray-400 mt-4">
                           <p>Generated on {new Date().toLocaleDateString()}</p>
                           <p>Invoice #{selectedSale.invoice}</p>
                         </div>
                       </div>
                     </div>
                   </div>
                </div>
              </div>
            </div>
          );
        })()
      )}

      {tab === "settings" && (
        <BusinessSettings
          settings={db.settings}
          onUpdate={(newSettings) => {
            setDb(d => ({
              ...d,
              settings: { ...d.settings, ...newSettings }
            }));
            showSuccess('Settings updated successfully');
          }}
        />
      )}
      
      {tab === "users" && isAdmin() && (
        <UserManagement />
      )}
      
      {/* Modal Components */}
      <AddItemModal
        isOpen={showAddItemModal}
        onClose={() => setShowAddItemModal(false)}
        onAdd={(item) => {
          setDb(d => ({
            ...d,
            items: [...d.items, { ...item, id: uid("i") }]
          }));
        }}
        existingItems={db.items}
      />
      
      <StockAdjustmentModal
         isOpen={showStockAdjustmentModal}
         onClose={() => setShowStockAdjustmentModal(false)}
         onAdjust={inventoryManager.adjustStock}
         items={db.items}
       />
       
       <AddSaleModal
          isOpen={showAddSaleModal}
          onClose={() => setShowAddSaleModal(false)}
          onAdd={async (saleData) => {
            try {
              // Generate a unique invoice number using a timestamp and UUID to ensure uniqueness
              // This uses the uid function from types.ts with 's' parameter to generate a proper UUID
              const uuid = uid('s'); // 's' parameter generates a proper UUID for sales
              const timestamp = Date.now();
              const invoiceNumber = `INV-${timestamp}-${uuid}`;
              const saleDate = new Date().toISOString().split('T')[0];
              
              // Create sale records for each line item
              const newSales: any[] = [];
              let allStockReduced = true;
              
              // First, check if all items have sufficient stock
              for (const line of saleData.lines) {
                const item = db.items.find(i => i.sku === line.sku);
                if (!item) {
                  showError(`Item with SKU ${line.sku} not found`);
                  return;
                }
                if (item.qtyOnHand < line.qty) {
                  showError(`Insufficient stock for ${item.name}. Available: ${item.qtyOnHand}, Required: ${line.qty}`);
                  return;
                }
              }
              
              // Process each line item
              for (const line of saleData.lines) {
                const item = db.items.find(i => i.sku === line.sku);
                if (item) {
                  // Calculate line discount amount
                  const lineSubtotal = line.qty * line.unitPrice;
                  const lineDiscountAmount = line.discountType === 'percentage' 
                    ? (lineSubtotal * line.discountValue) / 100
                    : line.discountValue;
                  
                  // Calculate the total for this line item (unitPrice * qty - discountAmount)
                  const lineTotal = line.qty * line.unitPrice - lineDiscountAmount;
                  
                  const saleRecord = {
                    id: uid("s"),
                    invoice: invoiceNumber,
                    date: saleDate,
                    sku: line.sku,
                    qty: line.qty,
                    unitPrice: line.unitPrice,
                    discountType: line.discountType,
                    discountValue: line.discountValue,
                    discountAmount: lineDiscountAmount,
                    total: lineTotal, // Set the total field for each sale record
                    customerName: saleData.customerName,
                    customerPhone: saleData.customerPhone || '',
                    customerEmail: saleData.customerEmail && saleData.customerEmail.trim() ? saleData.customerEmail.trim() : null,
                    customerAddress: saleData.customerAddress || '',
                    shippingAmount: saleData.shippingAmount || 0,
                    status: 'Paid'
                  };
                  
                  newSales.push(saleRecord);
                }
              }
              
              // Update database with new sales and reduced inventory
              setDb(d => {
                const updatedItems = d.items.map(item => {
                  const lineForItem = saleData.lines.find((line: any) => line.sku === item.sku);
                  if (lineForItem) {
                    const newQty = item.qtyOnHand - lineForItem.qty;
                    const lowStockThreshold = d.settings.lowStockThreshold || 10;
                    
                    // Show real-time stock alerts during sale
                    if (newQty === 0) {
                      showWarning(`⚠️ ${item.name} is now out of stock after this sale!`);
                    } else if (newQty <= lowStockThreshold && item.qtyOnHand > lowStockThreshold) {
                      showWarning(`📦 ${item.name} is now low in stock (${newQty} remaining)`);
                    }
                    
                    return {
                      ...item,
                      qtyOnHand: newQty
                    };
                  }
                  return item;
                });
                
                return {
                  ...d,
                  sales: [...d.sales, ...newSales],
                  items: updatedItems
                };
              });
              
              const totalAmount = newSales.reduce((sum, sale) => sum + (sale.qty * sale.unitPrice - sale.discountAmount), 0);
              showSuccess(`✅ Sale ${invoiceNumber} created successfully! Total: ${db.settings.currency} ${totalAmount.toLocaleString()} (${newSales.length} item${newSales.length > 1 ? 's' : ''})`);
              return { invoiceNumber }; // Return invoice number for success notification
            } catch (error) {
              console.error('Error creating sale:', error);
              showError('Failed to create sale. Please try again.');
            }
          }}
          items={db.items}
          existingSales={db.sales}
        />

        <AddInvestmentModal
          isOpen={showAddInvestmentModal}
          onClose={() => setShowAddInvestmentModal(false)}
          onAdd={(txn) => {
            setDb(d => ({
              ...d,
              investTxns: [...d.investTxns, { ...txn, id: uid("t") }]
            }));
          }}
          partners={db.partners}
        />
      </div>
  );
}
 
// Using seed function imported from types.ts