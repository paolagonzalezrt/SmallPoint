import React, { useState, useMemo, useRef } from 'react';
import { usePos } from '../context/PosContext';
import { translations } from '../translations';
import { Modal } from './Modal';
import { 
  FolderTree, Plus, Search, Edit3, Trash2, ShieldAlert, Sliders, ListFilter, TrendingDown, ArrowDownUp, ChevronDown, RotateCcw,
  Upload, FileSpreadsheet, Download, Check, AlertCircle, FileText, Image as ImageIcon, ImagePlus, X, Link as LinkIcon
} from 'lucide-react';
import { Product, KardexType } from '../types';

const formatBtnText = (text: string): string => {
  if (!text) return '';
  const trimmed = text.trim();
  if (trimmed.length === 0) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
};

// Robust tokenizer for CSV text handling quotes, multiline values, BOM, and auto-delimiter
const parseCSVText = (text: string): string[][] => {
  let cleanText = text;
  if (cleanText.charCodeAt(0) === 0xFEFF) {
    cleanText = cleanText.slice(1);
  }

  // Detect auto delimiter from sample lines
  const firstLineEnd = cleanText.search(/\r?\n/);
  const sampleLine = firstLineEnd !== -1 ? cleanText.slice(0, firstLineEnd) : cleanText;
  
  const semicolonCount = (sampleLine.match(/;/g) || []).length;
  const tabCount = (sampleLine.match(/\t/g) || []).length;
  const commaCount = (sampleLine.match(/,/g) || []).length;

  let delimiter = ',';
  if (semicolonCount > commaCount && semicolonCount >= tabCount) {
    delimiter = ';';
  } else if (tabCount > commaCount && tabCount > semicolonCount) {
    delimiter = '\t';
  }

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentVal = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentVal += '"';
        i++; // skip escaped quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      currentRow.push(currentVal.trim().replace(/^["']|["']$/g, ''));
      currentVal = '';
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++; // skip \n in \r\n
      }
      currentRow.push(currentVal.trim().replace(/^["']|["']$/g, ''));
      if (currentRow.some(cell => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentVal = '';
    } else {
      currentVal += char;
    }
  }

  if (currentVal.length > 0 || currentRow.length > 0) {
    currentRow.push(currentVal.trim().replace(/^["']|["']$/g, ''));
    if (currentRow.some(cell => cell.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
};

// Flexible CSV Header mapping helper
const normalizeHeaderKey = (rawHeader: string): string => {
  if (!rawHeader) return '';
  let h = rawHeader.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  h = h.replace(/^["']|["']$/g, '').replace(/[\s_\-\.]+/g, ' ').trim();

  if (!h) return '';

  // Min stock check first
  if (h.includes('min') || h.includes('minimo')) return 'minStock';

  // Cost check
  if (h.includes('cost') || h.includes('costo') || h.includes('compra')) return 'costPrice';

  // Sale price check
  if (h.includes('venta') || h.includes('pvp') || h.includes('sale') || h.includes('precio') || h === 'price' || h === 'pv') return 'salePrice';

  // Barcode / SKU / Code
  if (h.includes('barra') || h.includes('barcode') || h.includes('upc') || h.includes('sku') || h.includes('codigo') || h === 'cod' || h === 'id') return 'barcode';

  // Category
  if (h.includes('categor') || h.includes('rubro') || h.includes('seccion') || h.includes('familia') || h.includes('grupo') || h.includes('linea')) return 'category';

  // Description
  if (h.includes('desc') || h.includes('detalle') || h.includes('observa') || h.includes('obs')) return 'description';

  // Image URL / Photo
  if (h.includes('image') || h.includes('imagen') || h.includes('foto') || h.includes('img') || h.includes('pic') || h.includes('picture') || h.includes('url')) return 'image';

  // Name
  if (h.includes('nombre') || h.includes('product') || h.includes('articulo') || h.includes('item') || h.includes('titulo') || h === 'name') return 'name';

  // Stock / Qty
  if (h.includes('stock') || h.includes('cant') || h.includes('qty') || h.includes('existencia') || h.includes('unidad') || h.includes('inventario')) return 'stock';

  return h;
};

// Robust number parser for Spanish/European (2,50 or 1.250,50) and US (2.50 or 1,250.50) formats
const parseSpanishNumber = (val: string, defaultVal = 0): number => {
  if (!val) return defaultVal;
  let cleaned = val.replace(/[$€\s"'A-Za-z]/g, '').trim();
  if (!cleaned) return defaultVal;

  const hasDot = cleaned.includes('.');
  const hasComma = cleaned.includes(',');

  if (hasDot && hasComma) {
    if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
      // 1.250,50 -> 1250.50
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      // 1,250.50 -> 1250.50
      cleaned = cleaned.replace(/,/g, '');
    }
  } else if (hasComma) {
    // 2,50 -> 2.50
    cleaned = cleaned.replace(',', '.');
  }

  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? defaultVal : parsed;
};

export const ProductsView: React.FC = () => {
  const { 
    products, 
    kardexMovements, 
    addProduct, 
    updateProduct, 
    deleteProduct, 
    adjustStock, 
    importProducts,
    businessConfig, 
    activeLanguage,
    categories: posCategories
  } = usePos();

  const t = translations[activeLanguage];

  // Search, Filters & Tab states
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [kardexTypeFilter, setKardexTypeFilter] = useState('all');
  const [activeSubTab, setActiveSubTab] = useState<'catalog' | 'kardex'>('catalog');

  // Unique categories list combining configured categories and product categories
  const categories = useMemo(() => {
    const set = new Set([...(posCategories || []), ...products.map(p => p.category).filter(Boolean)]);
    return Array.from(set);
  }, [posCategories, products]);

  // Product Create/Edit Modal State
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodBarcode, setProdBarcode] = useState('');
  const [prodCategory, setProdCategory] = useState('');
  const [prodSalePrice, setProdSalePrice] = useState('');
  const [prodCostPrice, setProdCostPrice] = useState('');
  const [prodStock, setProdStock] = useState('');
  const [prodMinStock, setProdMinStock] = useState('');
  const [prodImage, setProdImage] = useState('');
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [prodError, setProdError] = useState('');

  // Stock Adjustment Modal State
  const [isAdjModalOpen, setIsAdjModalOpen] = useState(false);
  const [adjustingProductId, setAdjustingProductId] = useState<string | null>(null);
  const [adjType, setAdjType] = useState<KardexType>('in');
  const [adjQty, setAdjQty] = useState('');
  const [adjReason, setAdjReason] = useState('');
  const [adjError, setAdjError] = useState('');

  // CSV Import Modal State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [csvParsedData, setCsvParsedData] = useState<Omit<Product, 'id'>[] | null>(null);
  const [skippedRowsCount, setSkippedRowsCount] = useState(0);
  const [importError, setImportError] = useState('');
  const [importSuccessMsg, setImportSuccessMsg] = useState('');
  const [detectedHeadersSummary, setDetectedHeadersSummary] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleOpenImportModal = () => {
    setCsvParsedData(null);
    setSkippedRowsCount(0);
    setImportError('');
    setImportSuccessMsg('');
    setDetectedHeadersSummary('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    setIsImportModalOpen(true);
  };

  const parseCSVContent = (text: string) => {
    const rows = parseCSVText(text);
    if (rows.length === 0) {
      setImportError(activeLanguage === 'es' ? 'El archivo está vacío o no contiene datos válidos.' : 'File is empty or contains no valid data.');
      return;
    }

    // Examine first row as potential headers
    const rawHeaders = rows[0];
    const mappedHeaderKeys = rawHeaders.map(normalizeHeaderKey);

    // Check if row 0 contains a recognized name column or other product fields
    const hasNameHeader = mappedHeaderKeys.includes('name');
    const hasPriceHeader = mappedHeaderKeys.includes('salePrice');
    const hasBarcodeHeader = mappedHeaderKeys.includes('barcode');

    let colMap: Record<string, number> = {};
    let startRowIndex = 1;

    if (hasNameHeader || hasPriceHeader || hasBarcodeHeader) {
      // Row 0 is header row
      startRowIndex = 1;
      mappedHeaderKeys.forEach((key, idx) => {
        if (key && colMap[key] === undefined) {
          colMap[key] = idx;
        }
      });
    } else {
      // Row 0 might be data or unrecognized headers
      // Infer column positions based on index:
      const sampleVal0 = rawHeaders[0] || '';
      const sampleVal1 = rawHeaders[1] || '';

      const isSample0Code = /^[0-9A-Za-z\-_]{5,20}$/.test(sampleVal0) && !isNaN(Number(sampleVal0));

      if (isSample0Code && sampleVal1) {
        colMap['barcode'] = 0;
        colMap['name'] = 1;
        colMap['description'] = 2;
        colMap['category'] = 3;
        colMap['salePrice'] = 4;
        colMap['costPrice'] = 5;
        colMap['stock'] = 6;
      } else {
        colMap['name'] = 0;
        colMap['description'] = 1;
        colMap['category'] = 2;
        colMap['salePrice'] = 3;
        colMap['costPrice'] = 4;
        colMap['stock'] = 5;
        colMap['barcode'] = 6;
      }

      // Check if row 0 looks like actual product data (e.g. contains numbers/prices)
      const isRow0Data = rawHeaders.some(v => !isNaN(parseSpanishNumber(v, NaN)));
      if (isRow0Data) {
        startRowIndex = 0;
      } else {
        startRowIndex = 1;
      }
    }

    // Build human-readable summary of mapped columns
    const mappedNames: string[] = [];
    if (colMap['barcode'] !== undefined) mappedNames.push(activeLanguage === 'es' ? `Código (Col. ${colMap['barcode'] + 1})` : `Barcode (Col. ${colMap['barcode'] + 1})`);
    if (colMap['name'] !== undefined) mappedNames.push(activeLanguage === 'es' ? `Nombre (Col. ${colMap['name'] + 1})` : `Name (Col. ${colMap['name'] + 1})`);
    if (colMap['category'] !== undefined) mappedNames.push(activeLanguage === 'es' ? `Categoría (Col. ${colMap['category'] + 1})` : `Category (Col. ${colMap['category'] + 1})`);
    if (colMap['salePrice'] !== undefined) mappedNames.push(activeLanguage === 'es' ? `Precio Venta (Col. ${colMap['salePrice'] + 1})` : `Sale Price (Col. ${colMap['salePrice'] + 1})`);
    if (colMap['costPrice'] !== undefined) mappedNames.push(activeLanguage === 'es' ? `Costo (Col. ${colMap['costPrice'] + 1})` : `Cost (Col. ${colMap['costPrice'] + 1})`);
    if (colMap['stock'] !== undefined) mappedNames.push(activeLanguage === 'es' ? `Stock (Col. ${colMap['stock'] + 1})` : `Stock (Col. ${colMap['stock'] + 1})`);

    setDetectedHeadersSummary(mappedNames.join(' • '));

    const parsedProds: Omit<Product, 'id'>[] = [];
    let skipped = 0;

    for (let i = startRowIndex; i < rows.length; i++) {
      const row = rows[i];
      if (!row || row.length === 0 || (row.length === 1 && !row[0])) continue;

      const getVal = (key: string): string => {
        const colIdx = colMap[key];
        return colIdx !== undefined && row[colIdx] !== undefined ? row[colIdx].trim() : '';
      };

      let name = getVal('name');

      // Fallback name if name column was blank but row has content
      if (!name && colMap['name'] === undefined) {
        const nonNumCell = row.find(c => c.trim().length > 0 && isNaN(Number(c)));
        if (nonNumCell) name = nonNumCell.trim();
      }

      if (!name) {
        skipped++;
        continue;
      }

      const barcode = getVal('barcode');
      const description = getVal('description');
      const image = getVal('image');
      const category = getVal('category') || 'General';
      const salePrice = parseSpanishNumber(getVal('salePrice'), 0);
      const costPrice = parseSpanishNumber(getVal('costPrice'), 0);
      const stock = Math.floor(parseSpanishNumber(getVal('stock'), 0));
      const minStock = Math.floor(parseSpanishNumber(getVal('minStock'), 5));

      parsedProds.push({
        name,
        description,
        barcode,
        category: category || 'General',
        salePrice: Math.max(0, salePrice),
        costPrice: Math.max(0, costPrice),
        stock: Math.max(0, stock),
        minStock: Math.max(0, minStock),
        image: image || undefined
      });
    }

    if (parsedProds.length === 0) {
      setImportError(
        activeLanguage === 'es'
          ? 'No se pudieron mapear productos válidos. Verifique que el archivo contenga la columna "Nombre" o "Producto".'
          : 'Could not map valid products. Please check that the file includes a "Name" or "Product" column.'
      );
      setCsvParsedData(null);
    } else {
      setCsvParsedData(parsedProds);
      setSkippedRowsCount(skipped);
    }
  };

  const processCSVFile = (file: File) => {
    setImportError('');
    setImportSuccessMsg('');
    setDetectedHeadersSummary('');

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text || !text.trim()) {
        setImportError(activeLanguage === 'es' ? 'El archivo está vacío.' : 'File is empty.');
        return;
      }

      // Check for character encoding mismatch (replacement character \uFFFD)
      if (text.includes('\uFFFD')) {
        const isoReader = new FileReader();
        isoReader.onload = (isoEvent) => {
          const isoText = isoEvent.target?.result as string;
          parseCSVContent(isoText || text);
        };
        isoReader.readAsText(file, 'ISO-8859-1');
        return;
      }

      parseCSVContent(text);
    };

    reader.readAsText(file, 'UTF-8');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processCSVFile(file);
    }
  };

  const downloadCsvTemplate = () => {
    const isSpanish = activeLanguage === 'es';
    const headers = isSpanish
      ? ['Código de barra', 'Nombre', 'Descripción', 'Categoría', 'Precio de venta', 'Costo', 'Stock', 'Stock mínimo']
      : ['Barcode', 'Name', 'Description', 'Category', 'Sale Price', 'Cost Price', 'Stock', 'Minimum Stock'];

    const sampleRows = [
      ['7791234567891', 'Galletas de Chocolate 150g', 'Galletas crujientes sabor chocolate', 'Snacks', '2.50', '1.10', '30', '10'],
      ['7791234567892', 'Jugo de Naranja 1L', 'Jugo 100% natural sin azúcar', 'Bebidas', '3.80', '1.90', '20', '5'],
      ['7791234567893', 'Shampoo Anticaspa 400ml', 'Cuidado diario capilar', 'Perfumería', '5.20', '2.80', '15', '4']
    ];

    const csvContent = [headers.join(','), ...sampleRows.map(r => r.map(v => `"${v}"`).join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `plantilla_importacion_productos_${isSpanish ? 'es' : 'en'}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleConfirmImport = () => {
    if (!csvParsedData || csvParsedData.length === 0) return;
    const { added, updated } = importProducts(csvParsedData);
    const isSpanish = activeLanguage === 'es';
    const msg = isSpanish
      ? `¡Importación exitosa! ${added} producto(s) creado(s), ${updated} actualizado(s).`
      : `Import successful! ${added} product(s) added, ${updated} updated.`;

    setImportSuccessMsg(msg);
    setTimeout(() => {
      setIsImportModalOpen(false);
      setCsvParsedData(null);
      setSkippedRowsCount(0);
      setImportSuccessMsg('');
    }, 1500);
  };

  // Get active adjusting product info
  const adjustingProduct = useMemo(() => {
    return products.find(p => p.id === adjustingProductId) || null;
  }, [products, adjustingProductId]);

  // Filter products catalog
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = p.name.toLowerCase().includes(q) || p.barcode.includes(q) || p.category.toLowerCase().includes(q);
      const matchesCategory = categoryFilter === 'all' || p.category === categoryFilter;
      
      let matchesStock = true;
      if (stockFilter === 'inStock') {
        matchesStock = p.stock > p.minStock;
      } else if (stockFilter === 'lowStock') {
        matchesStock = p.stock > 0 && p.stock <= p.minStock;
      } else if (stockFilter === 'outOfStock') {
        matchesStock = p.stock <= 0;
      }

      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [products, searchQuery, categoryFilter, stockFilter]);

  // Filter Kardex ledger
  const filteredKardex = useMemo(() => {
    return kardexMovements.filter(m => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = m.productName.toLowerCase().includes(q) || m.reason.toLowerCase().includes(q);
      const matchesType = kardexTypeFilter === 'all' || m.type === kardexTypeFilter;
      return matchesSearch && matchesType;
    });
  }, [kardexMovements, searchQuery, kardexTypeFilter]);

  const handleClearCatalogFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setStockFilter('all');
  };

  const handleClearKardexFilters = () => {
    setSearchQuery('');
    setKardexTypeFilter('all');
  };

  // Handle open create
  const handleOpenCreate = () => {
    setEditingProduct(null);
    setProdName('');
    setProdDesc('');
    setProdBarcode('');
    setProdCategory('');
    setProdSalePrice('');
    setProdCostPrice('');
    setProdStock('0');
    setProdMinStock('5');
    setProdImage('');
    setProdError('');
    setIsProductModalOpen(true);
  };

  // Handle open edit
  const handleOpenEdit = (p: Product) => {
    setEditingProduct(p);
    setProdName(p.name);
    setProdDesc(p.description);
    setProdBarcode(p.barcode);
    setProdCategory(p.category);
    setProdSalePrice(p.salePrice.toString());
    setProdCostPrice(p.costPrice.toString());
    setProdStock(p.stock.toString());
    setProdMinStock(p.minStock.toString());
    setProdImage(p.image || '');
    setProdError('');
    setIsProductModalOpen(true);
  };

  // Handle image upload from computer file
  const handleImageFileChange = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setProdError(activeLanguage === 'es' ? 'Por favor seleccione un archivo de imagen válido (PNG, JPG, WEBP).' : 'Please select a valid image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const res = event.target?.result as string;
      setProdImage(res);
      setProdError('');
    };
    reader.readAsDataURL(file);
  };

  // Handle open adjustment
  const handleOpenAdjustment = (productId: string) => {
    setAdjustingProductId(productId);
    setAdjType('in');
    setAdjQty('');
    setAdjReason('');
    setAdjError('');
    setIsAdjModalOpen(true);
  };

  // Delete product
  const handleDeleteProduct = (p: Product) => {
    setProductToDelete(p);
  };

  const confirmDeleteProduct = () => {
    if (productToDelete) {
      deleteProduct(productToDelete.id);
      setProductToDelete(null);
    }
  };

  // Submit product create/edit
  const handleProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setProdError('');

    if (!prodName || !prodBarcode || !prodCategory || !prodSalePrice || !prodCostPrice || !prodMinStock) {
      setProdError(t.requiredFields);
      return;
    }

    const saleVal = parseFloat(prodSalePrice);
    const costVal = parseFloat(prodCostPrice);
    const minSVal = parseInt(prodMinStock);
    const stockVal = parseInt(prodStock) || 0;

    if (isNaN(saleVal) || saleVal < 0 || isNaN(costVal) || costVal < 0 || isNaN(minSVal) || minSVal < 0 || isNaN(stockVal) || stockVal < 0) {
      setProdError(activeLanguage === 'es' ? 'Por favor ingrese valores numéricos válidos superiores a cero.' : 'Please enter valid numbers.');
      return;
    }

    // Check barcode duplication on new products
    if (!editingProduct) {
      const isDup = products.some(p => p.barcode === prodBarcode);
      if (isDup) {
        setProdError(activeLanguage === 'es' ? 'Este código de barra ya se encuentra asignado a otro producto.' : 'This barcode is already assigned to another product.');
        return;
      }
    }

    if (editingProduct) {
      updateProduct({
        ...editingProduct,
        name: prodName,
        description: prodDesc,
        barcode: prodBarcode,
        category: prodCategory,
        salePrice: saleVal,
        costPrice: costVal,
        stock: stockVal,
        minStock: minSVal,
        image: prodImage.trim() || undefined
      });
    } else {
      addProduct({
        name: prodName,
        description: prodDesc,
        barcode: prodBarcode,
        category: prodCategory,
        salePrice: saleVal,
        costPrice: costVal,
        stock: stockVal,
        minStock: minSVal,
        image: prodImage.trim() || undefined
      });
    }

    setIsProductModalOpen(false);
  };

  // Submit stock adjustment
  const handleAdjustmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAdjError('');

    if (!adjustingProductId) return;

    const qtyVal = parseInt(adjQty);
    if (isNaN(qtyVal) || qtyVal < 0) {
      setAdjError(activeLanguage === 'es' ? 'Por favor ingrese una cantidad numérica válida mayor a cero.' : 'Please enter a valid amount.');
      return;
    }

    if (!adjReason.trim()) {
      setAdjError(activeLanguage === 'es' ? 'Debe declarar un motivo o nota explicativa para el Kardex.' : 'Please provide a reason.');
      return;
    }

    adjustStock(adjustingProductId, adjType, qtyVal, adjReason);
    setIsAdjModalOpen(false);
  };

  return (
    <div className="p-6 flex flex-col space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight">
            {t.productTitle}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleOpenImportModal}
            className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-none transition-all cursor-pointer shadow-xs flex items-center space-x-2 active:scale-98"
          >
            <Upload className="h-4 w-4 text-indigo-600" strokeWidth={1.6} />
            <span>{t.importCsv}</span>
          </button>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-none transition-all cursor-pointer shadow-xs flex items-center space-x-2 active:scale-98"
          >
            <Plus className="h-4 w-4" strokeWidth={1.6} />
            <span>{formatBtnText(t.newProduct)}</span>
          </button>
        </div>
      </div>

      {/* Sub Tabs: Catalog vs Kardex */}
      <div className="inline-flex w-fit items-center space-x-4">
        <button
          onClick={() => setActiveSubTab('catalog')}
          className={`pb-1.5 px-0.5 text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
            activeSubTab === 'catalog' 
              ? 'text-indigo-600 border-b-2 border-indigo-600' 
              : 'text-slate-500 hover:text-slate-800 border-b-2 border-transparent'
          }`}
        >
          <span>{activeLanguage === 'es' ? 'Catálogo' : 'Catalog'}</span>
        </button>
        <button
          onClick={() => setActiveSubTab('kardex')}
          className={`pb-1.5 px-0.5 text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
            activeSubTab === 'kardex' 
              ? 'text-indigo-600 border-b-2 border-indigo-600' 
              : 'text-slate-500 hover:text-slate-800 border-b-2 border-transparent'
          }`}
        >
          <span>{activeLanguage === 'es' ? 'Movimientos' : 'Movements'}</span>
        </button>
      </div>

      {/* Control row with quick search and filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between w-full">
        <div className="relative w-full sm:w-1/2 flex items-center h-[34px]">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-slate-800" strokeWidth={1.6} />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={activeSubTab === 'catalog' ? (activeLanguage === 'es' ? 'Buscar producto...' : 'Search product...') : (activeLanguage === 'es' ? 'Buscar movimientos...' : 'Search movements...')}
            className="w-full h-[34px] pl-9.5 pr-8 bg-[#f2f2f2] hover:bg-[#eaeaea] focus:bg-white text-xs font-normal text-slate-800 placeholder-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2 text-slate-800 hover:text-slate-900 p-1 rounded-none transition-colors cursor-pointer"
              title={activeLanguage === 'es' ? 'Limpiar búsqueda' : 'Clear search'}
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>
          )}
        </div>

        {/* Filters for Catalog */}
        {activeSubTab === 'catalog' && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-normal text-slate-500 shrink-0 px-1">
              {filteredProducts.length} {activeLanguage === 'es' ? (filteredProducts.length === 1 ? 'resultado' : 'resultados') : (filteredProducts.length === 1 ? 'result' : 'results')}
            </span>

            <div className="relative inline-block">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="appearance-none h-[34px] pl-3 pr-8 bg-[#f2f2f2] hover:bg-[#eaeaea] text-xs font-normal text-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all cursor-pointer"
              >
                <option value="all" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Todas las categorías' : 'All categories'}</option>
                {categories.map(cat => (
                  <option key={cat} value={cat} className="bg-white text-slate-800 py-1">{cat}</option>
                ))}
              </select>
              <ChevronDown className="h-4 w-4 text-slate-800 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.6} />
            </div>

            <div className="relative inline-block">
              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value)}
                className="appearance-none h-[34px] pl-3 pr-8 bg-[#f2f2f2] hover:bg-[#eaeaea] text-xs font-normal text-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all cursor-pointer"
              >
                <option value="all" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Todos los niveles de stock' : 'All stock levels'}</option>
                <option value="inStock" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Con stock' : 'In stock'}</option>
                <option value="lowStock" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Stock bajo' : 'Low stock'}</option>
                <option value="outOfStock" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Sin stock' : 'Out of stock'}</option>
              </select>
              <ChevronDown className="h-4 w-4 text-slate-800 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.6} />
            </div>

            <button
              onClick={handleClearCatalogFilters}
              className="h-[34px] w-[34px] bg-[#f2f2f2] hover:bg-[#eaeaea] text-slate-800 hover:text-slate-900 rounded-none transition-all cursor-pointer shrink-0 flex items-center justify-center border border-transparent"
              title={activeLanguage === 'es' ? 'Limpiar filtros' : 'Clear filters'}
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>
          </div>
        )}

        {/* Filters for Kardex / Movimientos */}
        {activeSubTab === 'kardex' && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-normal text-slate-500 shrink-0 px-1">
              {filteredKardex.length} {activeLanguage === 'es' ? (filteredKardex.length === 1 ? 'resultado' : 'resultados') : (filteredKardex.length === 1 ? 'result' : 'results')}
            </span>

            <div className="relative inline-block">
              <select
                value={kardexTypeFilter}
                onChange={(e) => setKardexTypeFilter(e.target.value)}
                className="appearance-none h-[34px] pl-3 pr-8 bg-[#f2f2f2] hover:bg-[#eaeaea] text-xs font-normal text-slate-800 rounded-none border border-transparent focus:border-slate-300 focus:outline-hidden transition-all cursor-pointer"
              >
                <option value="all" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Todos los movimientos' : 'All movements'}</option>
                <option value="in" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Entradas (+)' : 'Entries (+)'}</option>
                <option value="out" className="bg-white text-slate-800 py-1">{activeLanguage === 'es' ? 'Salidas (-)' : 'Exits (-)'}</option>
              </select>
              <ChevronDown className="h-4 w-4 text-slate-800 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.6} />
            </div>

            <button
              onClick={handleClearKardexFilters}
              className="h-[34px] w-[34px] bg-[#f2f2f2] hover:bg-[#eaeaea] text-slate-800 hover:text-slate-900 rounded-none transition-all cursor-pointer shrink-0 flex items-center justify-center border border-transparent"
              title={activeLanguage === 'es' ? 'Limpiar filtros' : 'Clear filters'}
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>
          </div>
        )}
      </div>

      {/* TAB 1: CATALOG TABLE */}
      {activeSubTab === 'catalog' && (
        <div className="bg-white rounded-none shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead className="bg-white text-slate-500 font-bold uppercase tracking-wider text-[9px] border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Código' : 'Code'}</th>
                  <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Producto' : 'Product'}</th>
                  <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Categoría' : 'Category'}</th>
                  <th className="px-4 py-3 text-right">{activeLanguage === 'es' ? 'Costo' : 'Cost'}</th>
                  <th className="px-4 py-3 text-right">{activeLanguage === 'es' ? 'Venta' : 'Price'}</th>
                  <th className="px-4 py-3 text-right">{activeLanguage === 'es' ? 'Stock Actual' : 'Current Stock'}</th>
                  <th className="px-4 py-3 text-center">{activeLanguage === 'es' ? 'Acciones' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 bg-white">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-slate-500 font-medium">
                      {activeLanguage === 'es' ? 'No se encontraron artículos que coincidan con su búsqueda.' : 'No items found matching your search.'}
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((p) => {
                    const isOutOfStock = p.stock <= 0;
                    const isLowStock = p.stock > 0 && p.stock <= p.minStock;

                    return (
                      <tr key={p.id} className="hover:bg-[#f8f8f8] transition-colors">
                        <td className="px-4 py-3 text-slate-500 font-medium">
                          {p.barcode}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center space-x-3 min-w-0 pr-3">
                            {p.image ? (
                              <img
                                src={p.image}
                                alt={p.name}
                                className="h-9 w-9 object-cover rounded-none bg-slate-100 shrink-0 border border-slate-200"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <div className="h-9 w-9 bg-slate-100 flex items-center justify-center shrink-0 border border-slate-200 text-slate-400">
                                <ImageIcon className="h-4 w-4 stroke-[1.5]" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="font-bold text-slate-800 truncate">{p.name}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-500 uppercase tracking-wider text-[10px]">
                          {p.category}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-500 font-medium">
                          {businessConfig.currency}{p.costPrice.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-800 font-bold">
                          {businessConfig.currency}{p.salePrice.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end space-x-2">
                            <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-none uppercase whitespace-nowrap ${
                              isOutOfStock ? 'bg-red-50 text-red-600' :
                              isLowStock ? 'bg-amber-50 text-amber-600' : 'bg-green-50 text-green-700'
                            }`}>
                              {isOutOfStock 
                                ? (activeLanguage === 'es' ? 'SIN STOCK' : 'OUT OF STOCK') 
                                : isLowStock 
                                  ? (activeLanguage === 'es' ? 'STOCK BAJO' : 'LOW STOCK') 
                                  : 'NORMAL'
                              }
                            </span>
                            <span className="font-bold text-slate-800 font-mono">
                              {p.stock} u
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex items-center justify-center space-x-1">
                            {/* Stock Adjustment trigger */}
                            <button
                              onClick={() => handleOpenAdjustment(p.id)}
                              className="p-1 text-slate-800 hover:text-indigo-600 transition-colors cursor-pointer"
                              title={t.adjustStock}
                            >
                              <Sliders className="h-3.5 w-3.5" strokeWidth={1.6} />
                            </button>
                            
                            {/* Edit trigger */}
                            <button
                              onClick={() => handleOpenEdit(p)}
                              className="p-1 text-slate-800 hover:text-indigo-600 transition-colors cursor-pointer"
                              title={t.editProduct}
                            >
                              <Edit3 className="h-3.5 w-3.5" strokeWidth={1.6} />
                            </button>

                            {/* Delete trigger */}
                            <button
                              onClick={() => handleDeleteProduct(p)}
                              className="p-1 text-slate-800 hover:text-rose-600 transition-colors cursor-pointer"
                              title={activeLanguage === 'es' ? 'Eliminar' : 'Delete'}
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: KARDEX TABLE */}
      {activeSubTab === 'kardex' && (
        <div className="bg-white rounded-none shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead className="bg-white text-slate-500 font-bold uppercase tracking-wider text-[9px] border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Fecha / Hora' : 'Date / Time'}</th>
                  <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Producto' : 'Product'}</th>
                  <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Movimiento' : 'Movement'}</th>
                  <th className="px-4 py-3 text-right">{activeLanguage === 'es' ? 'Cantidad' : 'Quantity'}</th>
                  <th className="px-4 py-3 text-left">{activeLanguage === 'es' ? 'Motivo / Nota' : 'Reason / Note'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 bg-white">
                {filteredKardex.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-500 font-medium">
                      {activeLanguage === 'es' ? 'No hay registros en el kardex que coincidan con los filtros.' : 'No records in Kardex matching your filters.'}
                    </td>
                  </tr>
                ) : (
                  filteredKardex.map((log) => {
                    const isIn = log.type === 'in';
                    return (
                      <tr key={log.id} className="hover:bg-[#f8f8f8] transition-colors">
                        <td className="px-4 py-3 text-slate-500 font-medium">
                          {new Date(log.timestamp).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-800">
                          {log.productName}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex px-2 py-0.5 m-0 rounded-none text-[9px] font-bold uppercase ${
                            isIn 
                              ? 'bg-green-50 text-green-700' 
                              : 'bg-red-50 text-red-600'
                          }`}>
                            {isIn 
                              ? (activeLanguage === 'es' ? 'ENTRADA' : 'ENTRY') 
                              : (activeLanguage === 'es' ? 'SALIDA' : 'EXIT')
                            }
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-slate-800">
                          {isIn ? '+' : '-'}{log.quantity}
                        </td>
                        <td className="px-4 py-3 text-slate-500 font-medium">
                          {log.reason}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PRODUCT CREATE/EDIT MODAL (Strictly Styled POS Style Modal) */}
      <Modal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        title={editingProduct ? t.editProduct : t.newProduct}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleProductSubmit} className="space-y-4">
          {prodError && (
            <div className="p-3 bg-red-50 text-red-600 text-xs rounded-none border border-red-100 font-medium">
              {prodError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {t.productBarcode}
              </label>
              <input
                type="text"
                required
                value={prodBarcode}
                onChange={(e) => setProdBarcode(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 111111, 222222"
                className="w-full px-3.5 py-2.5 border border-slate-200 bg-slate-50/50 rounded-none text-sm focus:outline-hidden font-mono focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {t.productCategory}
              </label>
              <div className="relative">
                <select
                  required
                  value={prodCategory}
                  onChange={(e) => setProdCategory(e.target.value)}
                  className="w-full appearance-none pl-3.5 pr-10 py-2.5 border border-slate-200 bg-slate-50/50 rounded-none text-sm focus:outline-hidden font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all cursor-pointer"
                >
                  <option value="" disabled>
                    {activeLanguage === 'es' ? 'Seleccionar' : 'Select'}
                  </option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <ChevronDown className="h-4 w-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t.productName}
            </label>
            <input
              type="text"
              required
              value={prodName}
              onChange={(e) => setProdName(e.target.value)}
              placeholder="e.g. Coca Cola 500ml"
              className="w-full px-3.5 py-2.5 border border-slate-200 bg-slate-50/50 rounded-none text-sm focus:outline-hidden font-extrabold text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t.productDesc}
            </label>
            <textarea
              value={prodDesc}
              onChange={(e) => setProdDesc(e.target.value)}
              placeholder="Describa el artículo para el catálogo..."
              rows={2}
              className="w-full px-3.5 py-2.5 border border-slate-200 bg-slate-50/50 rounded-none text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {t.productCostPrice} ({businessConfig.currency})
              </label>
              <input
                type="number"
                step="0.01"
                required
                min={0}
                value={prodCostPrice}
                onChange={(e) => setProdCostPrice(e.target.value)}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 border border-slate-200 bg-slate-50/50 rounded-none text-sm focus:outline-hidden font-mono focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {t.productSalePrice} ({businessConfig.currency})
              </label>
              <input
                type="number"
                step="0.01"
                required
                min={0}
                value={prodSalePrice}
                onChange={(e) => setProdSalePrice(e.target.value)}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 border border-slate-200 bg-slate-50/50 rounded-none text-sm focus:outline-hidden font-mono focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {editingProduct ? 'Añadir al Stock Actual' : t.productStock}
              </label>
              <input
                type="number"
                required
                min={0}
                value={prodStock}
                onChange={(e) => setProdStock(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 bg-slate-50/50 rounded-none text-sm focus:outline-hidden font-mono focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                {t.productMinStock}
              </label>
              <input
                type="number"
                required
                min={0}
                value={prodMinStock}
                onChange={(e) => setProdMinStock(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 bg-slate-50/50 rounded-none text-sm focus:outline-hidden font-mono focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {activeLanguage === 'es' ? 'Imagen del Producto' : 'Product Image'}
            </label>

            {prodImage ? (
              <div className="relative group p-2 border border-slate-200 bg-slate-50 flex items-center gap-3">
                <img
                  src={prodImage}
                  alt="Vista previa"
                  className="h-16 w-16 object-cover bg-white border border-slate-200 shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate">
                    {activeLanguage === 'es' ? 'Imagen cargada' : 'Image loaded'}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5 font-mono">
                    {prodImage.startsWith('data:') ? (activeLanguage === 'es' ? 'Archivo local' : 'Local file') : prodImage}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setProdImage('')}
                  className="p-1.5 text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                  title={activeLanguage === 'es' ? 'Quitar imagen' : 'Remove image'}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <label
                  onDragOver={(e) => { e.preventDefault(); setIsDraggingImage(true); }}
                  onDragLeave={() => setIsDraggingImage(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingImage(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleImageFileChange(file);
                  }}
                  className={`flex flex-col items-center justify-center p-4 border border-dashed cursor-pointer transition-all ${
                    isDraggingImage ? 'border-indigo-500 bg-indigo-50/50' : 'border-slate-300 bg-slate-50/50 hover:bg-slate-100/50'
                  }`}
                >
                  <Upload className="h-5 w-5 text-slate-400 mb-1" />
                  <span className="text-xs font-semibold text-slate-700 text-center">
                    {activeLanguage === 'es' ? 'Arrastra o haz clic para subir imagen' : 'Drag or click to upload image'}
                  </span>
                  <span className="text-[10px] text-slate-400 text-center mt-0.5">
                    PNG, JPG, WEBP, GIF
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImageFileChange(file);
                    }}
                  />
                </label>

                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <LinkIcon className="h-3.5 w-3.5" />
                  </div>
                  <input
                    type="url"
                    value={prodImage}
                    onChange={(e) => setProdImage(e.target.value)}
                    placeholder={activeLanguage === 'es' ? 'O pega una URL de imagen (https://...)' : 'Or paste an image URL (https://...)'}
                    className="w-full pl-8 pr-3 py-2 border border-slate-200 bg-slate-50/50 text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="w-full mt-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-3.5 px-4 rounded-none shadow-sm transition-all cursor-pointer active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {formatBtnText(t.saveProduct)}
          </button>
        </form>
      </Modal>

      {/* STOCK ADJUSTMENT MODAL (Strictly Styled POS Style Modal) */}
      <Modal
        isOpen={isAdjModalOpen}
        onClose={() => setIsAdjModalOpen(false)}
        title={t.adjustStockTitle}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleAdjustmentSubmit} className="space-y-4">
          {adjError && (
            <div className="p-3 bg-red-50 text-red-600 text-xs rounded-none border border-red-100 font-medium">
              {adjError}
            </div>
          )}

          {adjustingProduct && (
            <div className="bg-neutral-50 p-3.5 rounded-none flex justify-between items-center text-xs font-semibold">
              <span className="text-neutral-500">Producto: <b>{adjustingProduct.name}</b></span>
              <span className="text-neutral-600">Stock Actual: <b className="font-mono text-neutral-800">{adjustingProduct.stock} u</b></span>
            </div>
          )}

          {/* Adjustment Type Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              {t.adjustmentType}
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'in', label: t.adjIn },
                { id: 'out', label: t.adjOut },
                { id: 'adjustment', label: t.adjSet }
              ].map((item) => {
                const isSel = adjType === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAdjType(item.id as any)}
                    className={`
                      p-3 rounded-none border text-center cursor-pointer transition-all text-xs font-semibold
                      ${isSel 
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm' 
                        : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                      }
                    `}
                  >
                    {formatBtnText(item.label)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Qty field */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t.adjQty}
            </label>
            <input
              type="number"
              required
              min={0}
              value={adjQty}
              onChange={(e) => setAdjQty(e.target.value)}
              placeholder="e.g. 5, 10"
              className="w-full px-3.5 py-2.5 border border-slate-200 bg-slate-50/50 rounded-none text-sm focus:outline-hidden font-mono focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            />
          </div>

          {/* Reason field */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              {t.adjReason}
            </label>
            <input
              type="text"
              required
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              placeholder="e.g. Distribuidor / Merma / Rotura"
              className="w-full px-3.5 py-2.5 border border-slate-200 bg-slate-50/50 rounded-none text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            />
          </div>

          <button
            type="submit"
            className="w-full mt-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-3.5 px-4 rounded-none shadow-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {formatBtnText(t.applyAdjustment)}
          </button>
        </form>
      </Modal>

      {/* CSV IMPORT MODAL */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={() => {
          setIsImportModalOpen(false);
          setImportError('');
          setImportSuccessMsg('');
        }}
        title={t.importProductsTitle}
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4">
          {importSuccessMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-none text-xs font-bold flex items-center space-x-2">
              <Check className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>{importSuccessMsg}</span>
            </div>
          )}

          {importError && (
            <div className="p-3 bg-red-50 border border-red-100 text-red-600 rounded-none text-xs font-bold flex items-center space-x-2">
              <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
              <span>{importError}</span>
            </div>
          )}

          {/* Template Download & Instructions */}
          <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-none flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <p className="text-[11px] text-slate-500">
              {t.csvRequirements}
            </p>
            <button
              type="button"
              onClick={downloadCsvTemplate}
              className="px-3 py-2 bg-white hover:bg-slate-100 text-indigo-600 border border-slate-200 rounded-none text-xs font-bold transition-all shrink-0 flex items-center space-x-1.5 cursor-pointer shadow-2xs"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t.downloadTemplate}</span>
            </button>
          </div>

          {/* File Input dropzone */}
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-200 hover:border-indigo-400 bg-slate-50/50 hover:bg-indigo-50/20 rounded-none p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center space-y-2 group"
          >
            <div className="p-3 bg-white rounded-none border border-slate-200 group-hover:border-indigo-300 shadow-2xs transition-all">
              <FileSpreadsheet className="h-6 w-6 text-indigo-600" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">
                {t.dragCsvText}
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {activeLanguage === 'es' ? 'Soporta archivos .csv codificados en UTF-8' : 'Supports .csv files encoded in UTF-8'}
              </p>
            </div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".csv,text/csv"
              className="hidden"
            />
          </div>

          {/* Preview Section */}
          {csvParsedData && csvParsedData.length > 0 && (
            <div className="space-y-3 pt-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs font-bold text-slate-800">
                <span>{t.importPreviewTitle}</span>
                <div className="flex items-center space-x-2 text-[11px]">
                  <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-none font-bold">
                    {csvParsedData.length} {t.validProductsCount}
                  </span>
                  {skippedRowsCount > 0 && (
                    <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-100 rounded-none font-bold">
                      {skippedRowsCount} {t.skippedProductsCount}
                    </span>
                  )}
                </div>
              </div>

              {/* Table preview (max 5 rows) */}
              <div className="max-h-48 overflow-y-auto border border-slate-100 rounded-none bg-white">
                <table className="min-w-full text-[11px]">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[9px] sticky top-0">
                    <tr>
                      <th className="px-3 py-2 text-left">Código</th>
                      <th className="px-3 py-2 text-left">Producto</th>
                      <th className="px-3 py-2 text-left">Categoría</th>
                      <th className="px-3 py-2 text-right">Precio</th>
                      <th className="px-3 py-2 text-right">Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {csvParsedData.slice(0, 5).map((p, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="px-3 py-2 text-[10px] text-slate-500 font-medium">
                          {p.barcode || '-'}
                        </td>
                        <td className="px-3 py-2 font-bold text-slate-800">
                          {p.name}
                        </td>
                        <td className="px-3 py-2 font-semibold text-slate-500">
                          {p.category}
                        </td>
                        <td className="px-3 py-2 text-right font-bold text-slate-800">
                          {businessConfig.currency}{p.salePrice.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-right font-bold text-slate-800">
                          {p.stock}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {csvParsedData.length > 5 && (
                  <div className="p-2 bg-slate-50 text-center text-[10px] text-slate-500 font-medium border-t border-slate-100">
                    ... {activeLanguage === 'es' ? `y ${csvParsedData.length - 5} productos más` : `and ${csvParsedData.length - 5} more products`}
                  </div>
                )}
              </div>

              {/* Confirm Import Action */}
              <button
                type="button"
                onClick={handleConfirmImport}
                className="w-full mt-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-3.5 px-4 rounded-none shadow-md shadow-indigo-100 transition-all cursor-pointer flex items-center justify-center space-x-2 active:scale-98"
              >
                <Check className="h-4 w-4" />
                <span>{t.importBtnConfirm} ({csvParsedData.length})</span>
              </button>
            </div>
          )}
        </div>
      </Modal>

      {/* 4. DELETE PRODUCT CONFIRMATION MODAL */}
      <Modal
        isOpen={!!productToDelete}
        onClose={() => setProductToDelete(null)}
        title={activeLanguage === 'es' ? 'Eliminar producto' : 'Delete product'}
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-4 pt-1">
          <p className="text-xs text-slate-600 leading-relaxed font-normal">
            {activeLanguage === 'es' ? (
              <>
                ¿Está seguro de que desea eliminar "{productToDelete?.name}"?
                <br />
                Esta acción no se puede deshacer.
              </>
            ) : (
              <>
                Are you sure you want to delete "{productToDelete?.name}"?
                <br />
                This action cannot be undone.
              </>
            )}
          </p>

          <div className="grid grid-cols-2 gap-2.5 pt-2 w-full">
            <button
              type="button"
              onClick={() => setProductToDelete(null)}
              className="w-full py-2.5 rounded-none bg-slate-100 text-xs font-semibold text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer text-center"
            >
              {activeLanguage === 'es' ? 'Cancelar' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={confirmDeleteProduct}
              className="w-full py-2.5 rounded-none bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer text-center"
            >
              {activeLanguage === 'es' ? 'Eliminar' : 'Delete'}
            </button>
          </div>
        </div>
      </Modal>

    </div>
  );
};
