import React, { useState, useMemo } from 'react';
import { usePos } from '../context/PosContext';
import { translations } from '../translations';
import { Modal } from './Modal';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell 
} from 'recharts';
import { 
  BarChart3, AlertTriangle, Calendar, Archive, ShoppingBag, Search, ChevronDown, RotateCcw, Download, Check, PieChart as PieChartIcon
} from 'lucide-react';

const escapeCSV = (val: string | number | null | undefined): string => {
  if (val === null || val === undefined) return '""';
  const str = String(val);
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
};

const downloadCSV = (filename: string, csvContent: string) => {
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const formatShiftDuration = (startIso: string, endIso: string | null): string => {
  const start = new Date(startIso).getTime();
  const end = endIso ? new Date(endIso).getTime() : Date.now();
  if (isNaN(start)) return '-';
  const diffMinutes = Math.floor(Math.max(0, end - start) / (1000 * 60));
  const hours = Math.floor(diffMinutes / 60);
  const minutes = diffMinutes % 60;
  
  if (hours === 0 && minutes === 0) {
    return '< 1 min';
  }
  if (hours === 0) {
    return `${minutes} min`;
  }
  return `${hours}h ${minutes.toString().padStart(2, '0')}m`;
};

export const ReportsView: React.FC = () => {
  const { 
    sales, 
    products,
    customers, 
    kardexMovements, 
    coupons, 
    shifts, 
    businessConfig, 
    activeLanguage 
  } = usePos();

  const t = translations[activeLanguage];

  // Export Modal States
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportType, setExportType] = useState<'sales' | 'inventory' | 'shifts'>('sales');
  const [exportScope, setExportScope] = useState<'filtered' | 'all'>('filtered');
  const [exportSuccessAlert, setExportSuccessAlert] = useState(false);

  // Dates States
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'custom'>('week');
  const [shiftsSearchQuery, setShiftsSearchQuery] = useState('');
  const [shiftsCashierFilter, setShiftsCashierFilter] = useState('all');

  const cashiersList = useMemo(() => {
    const set = new Set<string>();
    shifts.forEach(s => {
      if (s.openedByName) set.add(s.openedByName);
    });
    return Array.from(set);
  }, [shifts]);

  // Custom range (defaults to last 7 days)
  const defaultStartDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  }, []);
  const defaultEndDate = useMemo(() => new Date().toISOString().split('T')[0], []);

  const [customStart, setCustomStart] = useState(defaultStartDate);
  const [customEnd, setCustomEnd] = useState(defaultEndDate);
  const [dateError, setDateError] = useState('');

  // Live date range picker resolver
  const activeRange = useMemo(() => {
    const today = new Date();
    const start = new Date();
    const end = new Date();

    if (period === 'today') {
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      return { start, end };
    } else if (period === 'week') {
      start.setDate(today.getDate() - 7);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      return { start, end };
    } else if (period === 'month') {
      start.setDate(today.getDate() - 30);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      return { start, end };
    } else {
      // Custom range with validation checks
      const cStart = new Date(customStart + 'T00:00:00');
      const cEnd = new Date(customEnd + 'T23:59:59');

      if (cStart > cEnd) {
        return null;
      }
      return { start: cStart, end: cEnd };
    }
  }, [period, customStart, customEnd]);

  // Shifts strictly filtered by active date range, search query and cashier
  const filteredShifts = useMemo(() => {
    if (!activeRange) return [];
    const { start, end } = activeRange;

    return shifts.filter(s => {
      const openedDate = new Date(s.openedAt);
      const matchesDate = openedDate >= start && openedDate <= end;
      if (!matchesDate) return false;

      const q = shiftsSearchQuery.toLowerCase().trim();
      const dateStr = openedDate.toLocaleDateString();
      const matchesSearch = !q || 
        s.openedByName.toLowerCase().includes(q) || 
        dateStr.toLowerCase().includes(q);
      const matchesCashier = shiftsCashierFilter === 'all' || s.openedByName.toLowerCase() === shiftsCashierFilter.toLowerCase();
      return matchesSearch && matchesCashier;
    });
  }, [shifts, shiftsSearchQuery, shiftsCashierFilter, activeRange]);

  const handleClearShiftsFilters = () => {
    setShiftsSearchQuery('');
    setShiftsCashierFilter('all');
  };

  // Handle custom date fields changes with automatic validation
  const handleCustomDateChange = (type: 'start' | 'end', value: string) => {
    setDateError('');
    if (type === 'start') {
      setCustomStart(value);
      if (value > customEnd) {
        setDateError(t.validationDateError);
      }
    } else {
      setCustomEnd(value);
      if (customStart > value) {
        setDateError(t.validationDateError);
      }
    }
  };

  // Filter sales matching the selected date range
  const filteredSales = useMemo(() => {
    if (!activeRange) return [];
    const { start, end } = activeRange;

    return sales.filter(s => {
      const saleDate = new Date(s.createdAt);
      return saleDate >= start && saleDate <= end;
    });
  }, [sales, activeRange]);

  // Calculate KPIs
  const kpis = useMemo(() => {
    if (filteredSales.length === 0) {
      return {
        revenue: 0,
        transactions: 0,
        averageTicket: 0,
        cashRevenue: 0,
        cardAndTransferRevenue: 0,
      };
    }

    const revenue = filteredSales.reduce((sum, s) => sum + s.total, 0);
    const transactions = filteredSales.length;
    const averageTicket = parseFloat((revenue / transactions).toFixed(2));

    const cashRevenue = filteredSales
      .filter(s => s.paymentMethod.toLowerCase() === 'efectivo')
      .reduce((sum, s) => sum + s.total, 0);

    const cardAndTransferRevenue = filteredSales
      .filter(s => s.paymentMethod.toLowerCase() !== 'efectivo')
      .reduce((sum, s) => sum + s.total, 0);

    return {
      revenue,
      transactions,
      averageTicket,
      cashRevenue,
      cardAndTransferRevenue
    };
  }, [filteredSales]);

  // Specialized Data
  const specializedData = useMemo(() => {
    if (!activeRange) return { customersCount: 0, inventoryMovements: 0, activeCouponsCount: 0 };
    const { start, end } = activeRange;

    const customersCount = customers.filter(c => {
      const cDate = new Date(c.createdAt);
      return cDate >= start && cDate <= end;
    }).length;

    const inventoryMovements = kardexMovements.filter(m => {
      const mDate = new Date(m.timestamp);
      return mDate >= start && mDate <= end;
    }).length;

    const activeCouponsCount = coupons.filter(c => c.isActive).length;

    return {
      customersCount,
      inventoryMovements,
      activeCouponsCount
    };
  }, [customers, kardexMovements, coupons, activeRange]);

  // 8 Metric cards
  const infoCards = [
    {
      title: activeLanguage === 'es' ? 'Ingresos totales' : 'Gross revenue',
      value: `${businessConfig.currency}${kpis.revenue.toFixed(2)}`,
    },
    {
      title: activeLanguage === 'es' ? 'Ventas totales' : 'Total sales',
      value: `${kpis.transactions} ${activeLanguage === 'es' ? 'ventas' : 'sales'}`,
    },
    {
      title: activeLanguage === 'es' ? 'Ticket promedio' : 'Average ticket',
      value: `${businessConfig.currency}${kpis.averageTicket.toFixed(2)}`,
    },
    {
      title: activeLanguage === 'es' ? 'Ventas en efectivo' : 'Cash sales',
      value: `${businessConfig.currency}${kpis.cashRevenue.toFixed(2)}`,
    },
    {
      title: activeLanguage === 'es' ? 'Ventas con tarjeta' : 'Card sales',
      value: `${businessConfig.currency}${kpis.cardAndTransferRevenue.toFixed(2)}`,
    },
    {
      title: activeLanguage === 'es' ? 'Clientes registrados' : 'Registered clients',
      value: `${specializedData.customersCount} ${activeLanguage === 'es' ? 'clientes' : 'clients'}`,
    },
    {
      title: activeLanguage === 'es' ? 'Movimientos inventario' : 'Inventory logs',
      value: `${specializedData.inventoryMovements} ${activeLanguage === 'es' ? 'movimientos' : 'logs'}`,
    },
    {
      title: activeLanguage === 'es' ? 'Cupones activos' : 'Active coupons',
      value: `${specializedData.activeCouponsCount} ${activeLanguage === 'es' ? 'cupones' : 'coupons'}`,
    },
  ];

  // Grouping logic for Recharts Bar Chart
  const chartData = useMemo(() => {
    if (filteredSales.length === 0) return [];

    if (period === 'today') {
      const hourMap: { [hour: string]: number } = {};
      filteredSales.forEach(s => {
        const d = new Date(s.createdAt);
        const hourLabel = `${String(d.getHours()).padStart(2, '0')}:00`;
        hourMap[hourLabel] = (hourMap[hourLabel] || 0) + s.total;
      });

      return Object.keys(hourMap).sort().map(hour => ({
        name: hour,
        Ventas: parseFloat(hourMap[hour].toFixed(2))
      }));
    } else if (period === 'week' || period === 'month') {
      const dayMap: { [day: string]: number } = {};
      filteredSales.forEach(s => {
        const d = new Date(s.createdAt);
        const dayLabel = d.toLocaleDateString(activeLanguage === 'es' ? 'es-ES' : 'en-US', { day: 'numeric', month: 'short' });
        dayMap[dayLabel] = (dayMap[dayLabel] || 0) + s.total;
      });

      const sortedKeys = Array.from(new Set(filteredSales.map(s => {
        const d = new Date(s.createdAt);
        return d.toLocaleDateString(activeLanguage === 'es' ? 'es-ES' : 'en-US', { day: 'numeric', month: 'short' });
      }))) as string[];

      return sortedKeys.map(day => ({
        name: day,
        Ventas: parseFloat((dayMap[day] || 0).toFixed(2))
      }));
    } else {
      const diffMs = activeRange ? (activeRange.end.getTime() - activeRange.start.getTime()) : 0;
      const diffDays = diffMs / (1000 * 60 * 60 * 24);

      if (diffDays <= 2) {
        const hourMap: { [hour: string]: number } = {};
        filteredSales.forEach(s => {
          const d = new Date(s.createdAt);
          const hourLabel = `${String(d.getHours()).padStart(2, '0')}:00`;
          hourMap[hourLabel] = (hourMap[hourLabel] || 0) + s.total;
        });

        return Object.keys(hourMap).sort().map(hour => ({
          name: hour,
          Ventas: parseFloat(hourMap[hour].toFixed(2))
        }));
      } else {
        const dayMap: { [day: string]: number } = {};
        filteredSales.forEach(s => {
          const d = new Date(s.createdAt);
          const dayLabel = d.toLocaleDateString(activeLanguage === 'es' ? 'es-ES' : 'en-US', { day: 'numeric', month: 'short' });
          dayMap[dayLabel] = (dayMap[dayLabel] || 0) + s.total;
        });

        const sortedKeys = Array.from(new Set(filteredSales.map(s => {
          const d = new Date(s.createdAt);
          return d.toLocaleDateString(activeLanguage === 'es' ? 'es-ES' : 'en-US', { day: 'numeric', month: 'short' });
        }))) as string[];

        return sortedKeys.map(day => ({
          name: day,
          Ventas: parseFloat((dayMap[day] || 0).toFixed(2))
        }));
      }
    }
  }, [filteredSales, period, activeRange, activeLanguage]);

  // Sales distribution by category
  const categoryChartData = useMemo(() => {
    if (filteredSales.length === 0) return [];

    const catMap: { [cat: string]: number } = {};

    filteredSales.forEach(s => {
      s.items.forEach((item: any) => {
        // Category: try to find product in state, fallback to 'General'
        const prod = products.find(p => p.id === item.productId);
        const catName = prod?.category || 'General';
        // Amount: lineTotal (from SQLite) takes priority over price*quantity (in-session)
        const itemTotal = item.lineTotal ?? ((item.price ?? item.unitPrice ?? 0) * (item.quantity ?? 1));
        catMap[catName] = (catMap[catName] || 0) + itemTotal;
      });
    });

    if (Object.keys(catMap).length === 0) return [];

    const colors = [
      '#4f46e5', '#818cf8', '#06b6d4', '#8b5cf6',
      '#a855f7', '#f43f5e', '#3b82f6', '#f59e0b', '#64748b'
    ];

    return Object.keys(catMap).map((cat, idx) => ({
      name: cat,
      Monto: parseFloat(catMap[cat].toFixed(2)),
      color: colors[idx % colors.length]
    })).sort((a, b) => b.Monto - a.Monto);
  }, [filteredSales, products]);

  const handleExecuteExport = () => {
    const isSpanish = activeLanguage === 'es';

    if (exportType === 'sales') {
      const dataToExport = exportScope === 'filtered' ? filteredSales : sales;
      if (dataToExport.length === 0) {
        alert(t.noDataToExport);
        return;
      }
      const headers = isSpanish
        ? ['N° Ticket', 'Fecha y Hora', 'Cliente', 'Cajero', 'Método de Pago', 'Subtotal', 'Descuento', 'Impuesto', 'Total', 'Detalle de Productos']
        : ['Ticket #', 'Date & Time', 'Customer', 'Cashier', 'Payment Method', 'Subtotal', 'Discount', 'Tax', 'Total', 'Items Detail'];

      const rows = dataToExport.map(s => {
        const dateStr = new Date(s.createdAt).toLocaleString(isSpanish ? 'es-ES' : 'en-US');
        const itemsDetail = s.items.map(i => `${i.name} (x${i.quantity})`).join('; ');
        const paymentLabel = s.paymentMethod === 'efectivo'
          ? (isSpanish ? 'Efectivo' : 'Cash')
          : s.paymentMethod === 'tarjeta'
          ? (isSpanish ? 'Tarjeta' : 'Card')
          : (isSpanish ? 'Transferencia' : 'Transfer');

        return [
          escapeCSV(s.ticketNumber),
          escapeCSV(dateStr),
          escapeCSV(s.customerName || (isSpanish ? 'Público general' : 'General public')),
          escapeCSV(s.cashierName),
          escapeCSV(paymentLabel),
          escapeCSV(s.subtotal.toFixed(2)),
          escapeCSV(s.discount.toFixed(2)),
          escapeCSV(s.tax.toFixed(2)),
          escapeCSV(s.total.toFixed(2)),
          escapeCSV(itemsDetail)
        ].join(',');
      });

      const csvContent = [headers.map(escapeCSV).join(','), ...rows].join('\n');
      const filename = `ventas_${exportScope === 'filtered' ? period : 'historico'}_${new Date().toISOString().split('T')[0]}.csv`;
      downloadCSV(filename, csvContent);
    } else if (exportType === 'inventory') {
      if (products.length === 0) {
        alert(t.noDataToExport);
        return;
      }
      const headers = isSpanish
        ? ['ID', 'Código de Barras', 'Producto', 'Categoría', 'Precio Venta', 'Costo Adquisición', 'Stock Actual', 'Stock Mínimo', 'Valor Costo Total', 'Valor Venta Total']
        : ['ID', 'Barcode', 'Product Name', 'Category', 'Sale Price', 'Cost Price', 'Current Stock', 'Min Stock', 'Total Cost Value', 'Total Sale Value'];

      const rows = products.map(p => {
        const totalCostValue = (p.stock * p.costPrice).toFixed(2);
        const totalSaleValue = (p.stock * p.salePrice).toFixed(2);

        return [
          escapeCSV(p.id),
          escapeCSV(p.barcode || '-'),
          escapeCSV(p.name),
          escapeCSV(p.category),
          escapeCSV(p.salePrice.toFixed(2)),
          escapeCSV(p.costPrice.toFixed(2)),
          escapeCSV(p.stock),
          escapeCSV(p.minStock),
          escapeCSV(totalCostValue),
          escapeCSV(totalSaleValue)
        ].join(',');
      });

      const csvContent = [headers.map(escapeCSV).join(','), ...rows].join('\n');
      const filename = `inventario_${new Date().toISOString().split('T')[0]}.csv`;
      downloadCSV(filename, csvContent);
    } else if (exportType === 'shifts') {
      const dataToExport = exportScope === 'filtered' ? filteredShifts : shifts;
      if (dataToExport.length === 0) {
        alert(t.noDataToExport);
        return;
      }
      const headers = isSpanish
        ? ['ID Turno', 'Cajero', 'Fecha y Hora Apertura', 'Fecha y Hora Cierre', 'Horas', 'Efectivo Inicial', 'Ventas Efectivo', 'Ventas Tarjeta', 'Ventas Transferencia', 'Total Ventas', 'Efectivo Físico', 'Diferencia']
        : ['Shift ID', 'Cashier', 'Opened At', 'Closed At', 'Hours', 'Initial Cash', 'Cash Sales', 'Card Sales', 'Transfer Sales', 'Total Sales', 'Physical Cash', 'Difference'];

      const rows = dataToExport.map(s => {
        const openedStr = new Date(s.openedAt).toLocaleString(isSpanish ? 'es-ES' : 'en-US');
        const closedStr = s.closedAt ? new Date(s.closedAt).toLocaleString(isSpanish ? 'es-ES' : 'en-US') : (isSpanish ? 'En curso' : 'Active');
        const durationStr = formatShiftDuration(s.openedAt, s.closedAt);
        const totalSales = s.totalSalesEfectivo + s.totalSalesTarjeta + s.totalSalesTransferencia;

        return [
          escapeCSV(s.id),
          escapeCSV(s.openedByName),
          escapeCSV(openedStr),
          escapeCSV(closedStr),
          escapeCSV(durationStr),
          escapeCSV(s.initialCash.toFixed(2)),
          escapeCSV(s.totalSalesEfectivo.toFixed(2)),
          escapeCSV(s.totalSalesTarjeta.toFixed(2)),
          escapeCSV(s.totalSalesTransferencia.toFixed(2)),
          escapeCSV(totalSales.toFixed(2)),
          escapeCSV(s.finalCashPhysical !== null ? s.finalCashPhysical.toFixed(2) : '-'),
          escapeCSV(s.cashDifference !== null ? s.cashDifference.toFixed(2) : '-')
        ].join(',');
      });

      const csvContent = [headers.map(escapeCSV).join(','), ...rows].join('\n');
      const filename = `turnos_${new Date().toISOString().split('T')[0]}.csv`;
      downloadCSV(filename, csvContent);
    }

    setExportSuccessAlert(true);
    setTimeout(() => {
      setExportSuccessAlert(false);
      setIsExportModalOpen(false);
    }, 1200);
  };

  return (
    <div className="p-6 space-y-6">
      
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight">
            {t.reportsTitle}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setExportType('sales');
              setIsExportModalOpen(true);
            }}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-none transition-all cursor-pointer shadow-xs active:scale-98 flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            <span>{t.exportCsv}</span>
          </button>
        </div>
      </div>

      {/* Date Filters & Calendar Pickers */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'today', label: t.periodToday },
            { id: 'week', label: t.periodWeek },
            { id: 'month', label: t.periodMonth },
            { id: 'custom', label: t.periodCustom }
          ].map(p => (
            <React.Fragment key={p.id}>
              <button
                onClick={() => {
                  setPeriod(p.id as any);
                  setDateError('');
                }}
                className={`
                  h-[34px] px-3.5 text-xs font-semibold rounded-none cursor-pointer transition-all shadow-xs border border-transparent
                  ${period === p.id 
                    ? 'bg-indigo-600 text-white hover:bg-indigo-700' 
                    : 'bg-[#f2f2f2] hover:bg-[#eaeaea] text-slate-800'
                  }
                `}
              >
                {p.label}
              </button>

              {p.id === 'custom' && period === 'custom' && (
                <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-500 sm:ml-3.5 ml-2">
                  <div className="flex items-center space-x-2">
                    <span className="shrink-0">{activeLanguage === 'es' ? 'Desde:' : 'From:'}</span>
                    <input
                      type="date"
                      value={customStart}
                      onChange={(e) => handleCustomDateChange('start', e.target.value)}
                      className="h-[34px] px-3 bg-[#f2f2f2] hover:bg-[#eaeaea] focus:bg-white text-xs font-medium text-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all shadow-xs"
                    />
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="shrink-0">{activeLanguage === 'es' ? 'Hasta:' : 'To:'}</span>
                    <input
                      type="date"
                      value={customEnd}
                      onChange={(e) => handleCustomDateChange('end', e.target.value)}
                      className="h-[34px] px-3 bg-[#f2f2f2] hover:bg-[#eaeaea] focus:bg-white text-xs font-medium text-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all shadow-xs"
                    />
                  </div>
                </div>
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Error box */}
        {period === 'custom' && dateError && (
          <div className="inline-flex items-center space-x-2 text-xs text-rose-600 bg-rose-50 px-3 py-1.5 rounded-none font-medium border border-rose-100 shadow-xs">
            <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0" />
            <span>{dateError}</span>
          </div>
        )}
      </div>

      {/* 8 UNIFORM KPI CARDS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
        {infoCards.map((card, idx) => (
          <div key={idx} className="p-3.5 bg-white rounded-none shadow-xs flex items-center justify-between gap-3">
            <span className="text-[11px] font-medium text-slate-500 truncate">
              {card.title}
            </span>
            <span className="text-xs font-bold text-slate-800 shrink-0">
              {card.value}
            </span>
          </div>
        ))}
      </div>

      {/* 2 CHARTS SIDE BY SIDE */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 w-full">
        {/* CHART 1: DESEMPEÑO DE VENTAS */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            {t.chartTitle}
          </h3>

          {chartData.length === 0 ? (
            <div className="h-64 bg-white rounded-none flex flex-col items-center justify-center text-center text-slate-500 p-4 shadow-xs">
              <BarChart3 className="h-8 w-8 text-slate-300 mb-2" />
              <p className="text-xs font-medium">{t.emptyChart}</p>
            </div>
          ) : (
            <div className="w-full h-64 bg-white rounded-none p-4 shadow-xs">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 9, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ background: '#fff', border: '1px solid #f1f5f9', borderRadius: '0px', fontSize: '11px', fontWeight: 'bold', color: '#1e293b' }} 
                    cursor={{ fill: 'rgba(79, 70, 229, 0.03)' }}
                  />
                  <Bar dataKey="Ventas" fill="#4f46e5" radius={[0, 0, 0, 0]} barSize={32} animationDuration={600} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* CHART 2: VENTAS POR CATEGORÍA */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            {activeLanguage === 'es' ? 'Ventas por Categoría' : 'Sales by Category'}
          </h3>

          {categoryChartData.length === 0 ? (
            <div className="h-64 bg-white rounded-none flex flex-col items-center justify-center text-center text-slate-500 p-4 shadow-xs">
              <PieChartIcon className="h-8 w-8 text-slate-300 mb-2" />
              <p className="text-xs font-medium">{t.emptyChart}</p>
            </div>
          ) : (
            <div className="w-full h-64 bg-white rounded-none p-4 shadow-xs">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={38}
                    outerRadius={62}
                    paddingAngle={2}
                    dataKey="Monto"
                    nameKey="name"
                    label={({ cx, cy, midAngle, outerRadius, percent, name }: any) => {
                      if (percent <= 0.02) return null;
                      const RADIAN = Math.PI / 180;
                      const radius = outerRadius + 12;
                      const x = cx + radius * Math.cos(-midAngle * RADIAN);
                      const y = cy + radius * Math.sin(-midAngle * RADIAN);

                      return (
                        <text
                          x={x}
                          y={y}
                          fill="#64748b"
                          textAnchor={x > cx ? 'start' : 'end'}
                          dominantBaseline="central"
                          style={{ fontSize: '10px', fill: '#64748b', fontWeight: 500 }}
                        >
                          {`${name} ${(percent * 100).toFixed(0)}%`}
                        </text>
                      );
                    }}
                    labelLine={false}
                    animationDuration={600}
                  >
                    {categoryChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="#ffffff" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number) => [`${businessConfig.currency}${value.toFixed(2)}`, activeLanguage === 'es' ? 'Ventas' : 'Sales']}
                    contentStyle={{ background: '#fff', border: '1px solid #f1f5f9', borderRadius: '0px', fontSize: '11px', fontWeight: 'bold', color: '#1e293b' }} 
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* AUDIT SHIFT DETAILS TABLE */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            {activeLanguage === 'es' ? 'Historial de turnos' : 'Shift history'}
          </h3>
        </div>

        {/* Control row with quick search and filters */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between w-full">
          <div className="relative w-full sm:w-1/2 flex items-center h-[34px]">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-800" strokeWidth={1.6} />
            </div>
            <input
              type="text"
              value={shiftsSearchQuery}
              onChange={(e) => setShiftsSearchQuery(e.target.value)}
              placeholder={activeLanguage === 'es' ? 'Buscar turno...' : 'Search shift...'}
              className="w-full h-[34px] pl-9.5 pr-8 bg-[#f2f2f2] hover:bg-[#eaeaea] focus:bg-white text-xs font-normal text-slate-800 placeholder-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all"
            />
            {shiftsSearchQuery && (
              <button
                onClick={() => setShiftsSearchQuery('')}
                className="absolute right-2 text-slate-800 hover:text-slate-900 p-1 rounded-none transition-colors cursor-pointer"
                title={activeLanguage === 'es' ? 'Limpiar búsqueda' : 'Clear search'}
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-normal text-slate-500 shrink-0 px-1">
              {filteredShifts.length} {activeLanguage === 'es' ? (filteredShifts.length === 1 ? 'resultado' : 'resultados') : (filteredShifts.length === 1 ? 'result' : 'results')}
            </span>

            <div className="relative inline-block">
              <select
                value={shiftsCashierFilter}
                onChange={(e) => setShiftsCashierFilter(e.target.value)}
                className="appearance-none h-[34px] pl-3 pr-8 bg-[#f2f2f2] hover:bg-[#eaeaea] text-xs font-normal text-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all cursor-pointer"
              >
                <option value="all" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Todos los cajeros' : 'All cashiers'}</option>
                {cashiersList.map(c => (
                  <option key={c} value={c} className="bg-white text-slate-800 py-1">{c}</option>
                ))}
              </select>
              <ChevronDown className="h-4 w-4 text-slate-800 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.6} />
            </div>

            <button
              onClick={handleClearShiftsFilters}
              className="h-[34px] w-[34px] bg-[#f2f2f2] hover:bg-[#eaeaea] text-slate-800 hover:text-slate-900 rounded-none transition-all cursor-pointer shrink-0 flex items-center justify-center border border-transparent"
              title={activeLanguage === 'es' ? 'Limpiar filtros' : 'Clear filters'}
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>
          </div>
        </div>

        <div className="bg-white rounded-none shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full table-fixed text-xs">
              <thead className="bg-white text-slate-500 font-bold uppercase tracking-wider text-[9px] border-b border-slate-100">
                <tr>
                  <th className="pl-4 pr-4 py-3 text-left w-[20%]">{activeLanguage === 'es' ? 'Cajero' : 'Cashier'}</th>
                  <th className="px-4 py-3 text-left w-[17%]">{activeLanguage === 'es' ? 'Inicio' : 'Start'}</th>
                  <th className="px-4 py-3 text-left w-[17%]">{activeLanguage === 'es' ? 'Fin' : 'End'}</th>
                  <th className="px-3 py-3 text-right w-[11.5%]">{t.auditedInitial}</th>
                  <th className="px-3 py-3 text-right w-[11.5%]">{t.auditedSales}</th>
                  <th className="px-3 py-3 text-right w-[11.5%]">{t.auditedClosing}</th>
                  <th className="pl-3 pr-4 py-3 text-right w-[11.5%]">{t.auditedDiff}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 bg-white">
                {filteredShifts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-slate-500 font-medium">
                      {activeLanguage === 'es' ? 'No se encontraron turnos que coincidan con la búsqueda.' : 'No shifts found matching your search.'}
                    </td>
                  </tr>
                ) : (
                  filteredShifts.map((s) => {
                    const salesSum = s.totalSalesEfectivo + s.totalSalesTarjeta + s.totalSalesTransferencia;
                    const openedDate = new Date(s.openedAt);
                    const closedDate = s.closedAt ? new Date(s.closedAt) : null;

                    return (
                      <tr key={s.id} className="hover:bg-[#f8f8f8] transition-colors">
                        <td className="pl-4 pr-4 py-3 text-slate-800 font-bold whitespace-nowrap truncate">
                          {s.openedByName}
                        </td>
                        <td className="px-4 py-3 text-slate-500 font-normal whitespace-nowrap">
                          {openedDate.toLocaleDateString()} {openedDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="px-4 py-3 text-slate-500 font-normal whitespace-nowrap">
                          {closedDate ? (
                            `${closedDate.toLocaleDateString()} ${closedDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                          ) : (
                            <span className="text-[8px] font-bold px-1.5 py-0.5 rounded-none uppercase whitespace-nowrap bg-green-50 text-green-700">
                              {activeLanguage === 'es' ? 'EN CURSO' : 'IN PROGRESS'}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right text-slate-500 font-medium whitespace-nowrap">
                          {businessConfig.currency}{s.initialCash.toFixed(2)}
                        </td>
                        <td className="px-3 py-3 text-right text-slate-500 font-medium whitespace-nowrap">
                          {businessConfig.currency}{salesSum.toFixed(2)}
                        </td>
                        <td className="px-3 py-3 text-right font-bold text-slate-800 whitespace-nowrap">
                          {s.finalCashPhysical !== null ? `${businessConfig.currency}${s.finalCashPhysical.toFixed(2)}` : '-'}
                        </td>
                        <td className={`pl-3 pr-4 py-3 text-right font-bold whitespace-nowrap ${
                          s.cashDifference === null ? 'text-slate-500 font-medium' :
                          s.cashDifference === 0 ? 'text-slate-800' :
                          s.cashDifference > 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}>
                          {s.cashDifference !== null ? (
                            <>
                              {s.cashDifference >= 0 ? '+' : ''}
                              {businessConfig.currency}{s.cashDifference.toFixed(2)}
                            </>
                          ) : '-'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* EXPORT DATA MODAL */}
      <Modal
        isOpen={isExportModalOpen}
        onClose={() => {
          setIsExportModalOpen(false);
          setExportSuccessAlert(false);
        }}
        title={t.exportModalTitle}
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-5">
          {exportSuccessAlert && (
            <div className="p-3 bg-green-50 text-green-700 rounded-none text-xs font-semibold flex items-center space-x-2 border border-green-100">
              <Check className="h-4 w-4 text-green-600 shrink-0" />
              <span>{t.exportSuccessMsg}</span>
            </div>
          )}

          {/* Section 1: Type Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-2">
              {t.exportDataType}
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setExportType('sales')}
                className={`p-3 rounded-none border text-left flex flex-col justify-between transition-all cursor-pointer ${
                  exportType === 'sales'
                    ? 'bg-slate-50 border-indigo-600 text-indigo-900 font-semibold shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ShoppingBag className={`h-4 w-4 mb-2 ${exportType === 'sales' ? 'text-indigo-600' : 'text-slate-400'}`} />
                <span className="text-xs">{t.exportSales}</span>
              </button>

              <button
                type="button"
                onClick={() => setExportType('inventory')}
                className={`p-3 rounded-none border text-left flex flex-col justify-between transition-all cursor-pointer ${
                  exportType === 'inventory'
                    ? 'bg-slate-50 border-indigo-600 text-indigo-900 font-semibold shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Archive className={`h-4 w-4 mb-2 ${exportType === 'inventory' ? 'text-indigo-600' : 'text-slate-400'}`} />
                <span className="text-xs">{t.exportInventory}</span>
              </button>

              <button
                type="button"
                onClick={() => setExportType('shifts')}
                className={`p-3 rounded-none border text-left flex flex-col justify-between transition-all cursor-pointer ${
                  exportType === 'shifts'
                    ? 'bg-slate-50 border-indigo-600 text-indigo-900 font-semibold shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Calendar className={`h-4 w-4 mb-2 ${exportType === 'shifts' ? 'text-indigo-600' : 'text-slate-400'}`} />
                <span className="text-xs">{t.exportShifts}</span>
              </button>
            </div>
          </div>

          {/* Section 2: Scope Selection (for sales & shifts) */}
          {exportType !== 'inventory' && (
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-2">
                {t.exportPeriodScope}
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setExportScope('filtered')}
                  className={`p-3 rounded-none border text-left transition-all cursor-pointer ${
                    exportScope === 'filtered'
                      ? 'bg-slate-50 border-indigo-600 text-indigo-900 font-semibold shadow-xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-semibold">{t.exportSelectedPeriod}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {exportType === 'sales'
                      ? `${filteredSales.length} ${activeLanguage === 'es' ? 'ventas' : 'sales'}`
                      : `${filteredShifts.length} ${activeLanguage === 'es' ? 'turnos' : 'shifts'}`}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setExportScope('all')}
                  className={`p-3 rounded-none border text-left transition-all cursor-pointer ${
                    exportScope === 'all'
                      ? 'bg-slate-50 border-indigo-600 text-indigo-900 font-semibold shadow-xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-semibold">{t.exportAllHistory}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {exportType === 'sales'
                      ? `${sales.length} ${activeLanguage === 'es' ? 'ventas' : 'sales'}`
                      : `${shifts.length} ${activeLanguage === 'es' ? 'turnos' : 'shifts'}`}
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Inventory Summary info */}
          {exportType === 'inventory' && (
            <div className="p-3 bg-slate-50 rounded-none border border-slate-100 text-xs text-slate-600">
              <span className="font-semibold text-slate-800">{products.length}</span> {activeLanguage === 'es' ? 'productos registrados en el inventario actual.' : 'registered products in current inventory.'}
            </div>
          )}

          {/* Download CTA */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleExecuteExport}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-none flex items-center justify-center space-x-2 transition-all shadow-xs cursor-pointer active:scale-98"
            >
              <Download className="h-4 w-4" />
              <span>{t.downloadCsvBtn}</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
