import { Product, Sale, Customer, User, Shift, KardexMovement, Coupon, CashTransaction } from '../types';

// Función para generar fecha aleatoria en los últimos N días
const randomDate = (daysAgo: number) => {
  const now = new Date();
  const randomDays = Math.floor(Math.random() * daysAgo);
  const date = new Date(now.getTime() - randomDays * 24 * 60 * 60 * 1000);
  return date.toISOString();
};

// Generar ID único
const generateId = (prefix: string) => `${prefix}_${Math.random().toString(36).substr(2, 9)}`;

// Datos de productos por tipo de negocio
export const DEMO_PRODUCTS = {
  retail: [
    // Abarrotes
    { name: 'Arroz Blanco 1kg', description: 'Arroz extra grano largo', category: 'Abarrotes', salePrice: 2.50, costPrice: 1.80, stock: 45, minStock: 10, barcode: '7501000101010', image: 'file:///C:/Users/paola/Desktop/imagenes/arroz.webp' },
    { name: 'Frijol Negro 1kg', description: 'Frijol negro selecto', category: 'Abarrotes', salePrice: 3.20, costPrice: 2.30, stock: 38, minStock: 10, barcode: '7501000101011', image: 'file:///C:/Users/paola/Desktop/imagenes/frijol.webp' },
    { name: 'Pasta Espagueti 500g', description: 'Pasta de trigo durum', category: 'Abarrotes', salePrice: 1.80, costPrice: 1.20, stock: 52, minStock: 15, barcode: '7501000101012' },
    { name: 'Aceite Vegetal 1L', description: 'Aceite de canola puro', category: 'Abarrotes', salePrice: 4.50, costPrice: 3.20, stock: 28, minStock: 8, barcode: '7501000101013', image: 'file:///C:/Users/paola/Desktop/imagenes/aceite.webp' },
    { name: 'Azúcar Refinada 1kg', description: 'Azúcar blanca refinada', category: 'Abarrotes', salePrice: 2.10, costPrice: 1.50, stock: 41, minStock: 12, barcode: '7501000101014' },
    { name: 'Sal de Mesa 1kg', description: 'Sal yodada de mesa', category: 'Abarrotes', salePrice: 0.80, costPrice: 0.50, stock: 60, minStock: 15, barcode: '7501000101015' },
    { name: 'Atún en Lata 140g', description: 'Atún en agua', category: 'Abarrotes', salePrice: 2.30, costPrice: 1.60, stock: 35, minStock: 10, barcode: '7501000101016' },
    { name: 'Mayonesa 450g', description: 'Mayonesa con limón', category: 'Abarrotes', salePrice: 3.50, costPrice: 2.40, stock: 22, minStock: 8, barcode: '7501000101017' },
    
    // Bebidas
    { name: 'Coca Cola 2L', description: 'Refresco de cola', category: 'Bebidas', salePrice: 3.80, costPrice: 2.50, stock: 48, minStock: 15, barcode: '7501000102010', image: 'file:///C:/Users/paola/Desktop/imagenes/cocacola.webp' },
    { name: 'Agua Natural 1.5L', description: 'Agua purificada', category: 'Bebidas', salePrice: 1.50, costPrice: 0.90, stock: 72, minStock: 20, barcode: '7501000102011', image: 'file:///C:/Users/paola/Desktop/imagenes/agua.webp' },
    { name: 'Jugo de Naranja 1L', description: 'Jugo 100% natural', category: 'Bebidas', salePrice: 4.20, costPrice: 2.80, stock: 31, minStock: 10, barcode: '7501000102012' },
    { name: 'Cerveza Lata 355ml', description: 'Cerveza clara', category: 'Bebidas', salePrice: 1.80, costPrice: 1.20, stock: 96, minStock: 24, barcode: '7501000102013' },
    { name: 'Leche Entera 1L', description: 'Leche pasteurizada', category: 'Bebidas', salePrice: 2.60, costPrice: 1.80, stock: 42, minStock: 12, barcode: '7501000102014', image: 'file:///C:/Users/paola/Desktop/imagenes/leche.webp' },
    { name: 'Café Soluble 200g', description: 'Café instantáneo', category: 'Bebidas', salePrice: 8.50, costPrice: 5.80, stock: 18, minStock: 5, barcode: '7501000102015' },
    
    // Snacks
    { name: 'Papas Fritas 150g', description: 'Papas saladas crujientes', category: 'Snacks', salePrice: 2.80, costPrice: 1.90, stock: 55, minStock: 15, barcode: '7501000103010', image: 'file:///C:/Users/paola/Desktop/imagenes/sabritas.webp' },
    { name: 'Galletas María 200g', description: 'Galletas de vainilla', category: 'Snacks', salePrice: 1.90, costPrice: 1.20, stock: 44, minStock: 12, barcode: '7501000103011', image: 'file:///C:/Users/paola/Desktop/imagenes/galletas.webp' },
    { name: 'Chocolate Barra 100g', description: 'Chocolate con leche', category: 'Snacks', salePrice: 2.50, costPrice: 1.60, stock: 38, minStock: 10, barcode: '7501000103012' },
    { name: 'Chicles Pack 5 piezas', description: 'Chicles sabor menta', category: 'Snacks', salePrice: 0.80, costPrice: 0.50, stock: 88, minStock: 20, barcode: '7501000103013' },
    { name: 'Palomitas Bolsa 100g', description: 'Palomitas mantequilla', category: 'Snacks', salePrice: 1.50, costPrice: 0.90, stock: 62, minStock: 15, barcode: '7501000103014' },
    
    // Lácteos
    { name: 'Queso Panela 400g', description: 'Queso fresco', category: 'Lácteos', salePrice: 5.80, costPrice: 4.00, stock: 24, minStock: 8, barcode: '7501000104010' },
    { name: 'Yogurt Natural 1L', description: 'Yogurt sin azúcar', category: 'Lácteos', salePrice: 3.50, costPrice: 2.30, stock: 28, minStock: 8, barcode: '7501000104011', image: 'file:///C:/Users/paola/Desktop/imagenes/yogurt.webp' },
    { name: 'Mantequilla 250g', description: 'Mantequilla sin sal', category: 'Lácteos', salePrice: 4.20, costPrice: 2.90, stock: 32, minStock: 10, barcode: '7501000104012' },
    { name: 'Crema Ácida 200ml', description: 'Crema para cocinar', category: 'Lácteos', salePrice: 2.80, costPrice: 1.90, stock: 26, minStock: 8, barcode: '7501000104013' },
    
    // Limpieza
    { name: 'Detergente Líquido 1L', description: 'Detergente concentrado', category: 'Limpieza', salePrice: 6.50, costPrice: 4.20, stock: 22, minStock: 8, barcode: '7501000105010', image: 'file:///C:/Users/paola/Desktop/imagenes/detergente.webp' },
    { name: 'Jabón de Baño 3 pack', description: 'Jabón antibacterial', category: 'Limpieza', salePrice: 3.20, costPrice: 2.10, stock: 36, minStock: 10, barcode: '7501000105011' },
    { name: 'Cloro 1L', description: 'Blanqueador multiusos', category: 'Limpieza', salePrice: 2.50, costPrice: 1.60, stock: 28, minStock: 8, barcode: '7501000105012' },
    { name: 'Esponja Cocina Pack 3', description: 'Esponjas doble cara', category: 'Limpieza', salePrice: 1.80, costPrice: 1.10, stock: 42, minStock: 12, barcode: '7501000105013' },
    { name: 'Papel Higiénico 4 rollos', description: 'Papel suave doble hoja', category: 'Limpieza', salePrice: 4.50, costPrice: 3.00, stock: 38, minStock: 10, barcode: '7501000105014' },
  ],
  
  food: [
    // Cafetería
    { name: 'Café Americano', description: 'Café de grano selecto', category: 'Cafetería', salePrice: 2.50, costPrice: 0.80, stock: 0, minStock: 0, barcode: 'CAFE001' },
    { name: 'Cappuccino', description: 'Espresso con leche vaporizada', category: 'Cafetería', salePrice: 3.80, costPrice: 1.20, stock: 0, minStock: 0, barcode: 'CAFE002' },
    { name: 'Latte Vainilla', description: 'Café con leche y vainilla', category: 'Cafetería', salePrice: 4.20, costPrice: 1.50, stock: 0, minStock: 0, barcode: 'CAFE003' },
    { name: 'Espresso Doble', description: 'Doble shot de espresso', category: 'Cafetería', salePrice: 3.00, costPrice: 0.90, stock: 0, minStock: 0, barcode: 'CAFE004' },
    { name: 'Frappé Moka', description: 'Café helado con chocolate', category: 'Cafetería', salePrice: 5.50, costPrice: 1.90, stock: 0, minStock: 0, barcode: 'CAFE005' },
    
    // Bebidas
    { name: 'Jugo Natural Naranja', description: 'Jugo recién exprimido', category: 'Bebidas', salePrice: 3.50, costPrice: 1.50, stock: 0, minStock: 0, barcode: 'BEB001' },
    { name: 'Limonada Mineral', description: 'Agua mineral con limón', category: 'Bebidas', salePrice: 2.80, costPrice: 1.00, stock: 0, minStock: 0, barcode: 'BEB002' },
    { name: 'Smoothie Frutas', description: 'Batido de frutas mixtas', category: 'Bebidas', salePrice: 5.00, costPrice: 2.20, stock: 0, minStock: 0, barcode: 'BEB003' },
    { name: 'Té Helado', description: 'Té frío con limón', category: 'Bebidas', salePrice: 2.50, costPrice: 0.90, stock: 0, minStock: 0, barcode: 'BEB004' },
    
    // Platos Fuertes
    { name: 'Hamburguesa Clásica', description: 'Carne, queso, lechuga, tomate', category: 'Platos Fuertes', salePrice: 8.50, costPrice: 3.80, stock: 0, minStock: 0, barcode: 'PLATO001' },
    { name: 'Pasta Carbonara', description: 'Pasta con salsa de crema', category: 'Platos Fuertes', salePrice: 9.80, costPrice: 4.20, stock: 0, minStock: 0, barcode: 'PLATO002' },
    { name: 'Ensalada César', description: 'Lechuga, pollo, parmesano', category: 'Platos Fuertes', salePrice: 7.50, costPrice: 3.20, stock: 0, minStock: 0, barcode: 'PLATO003' },
    { name: 'Pizza Margarita', description: 'Tomate, mozzarella, albahaca', category: 'Platos Fuertes', salePrice: 12.00, costPrice: 5.50, stock: 0, minStock: 0, barcode: 'PLATO004' },
    { name: 'Wrap de Pollo', description: 'Tortilla con pollo y vegetales', category: 'Platos Fuertes', salePrice: 6.80, costPrice: 3.00, stock: 0, minStock: 0, barcode: 'PLATO005' },
    { name: 'Sándwich Club', description: 'Triple pan con jamón y queso', category: 'Platos Fuertes', salePrice: 7.20, costPrice: 3.20, stock: 0, minStock: 0, barcode: 'PLATO006' },
    
    // Postres
    { name: 'Cheesecake', description: 'Pastel de queso con frutos', category: 'Postres', salePrice: 4.50, costPrice: 1.80, stock: 0, minStock: 0, barcode: 'POST001' },
    { name: 'Brownie con Helado', description: 'Brownie de chocolate caliente', category: 'Postres', salePrice: 5.20, costPrice: 2.10, stock: 0, minStock: 0, barcode: 'POST002' },
    { name: 'Tiramisú', description: 'Postre italiano de café', category: 'Postres', salePrice: 5.80, costPrice: 2.50, stock: 0, minStock: 0, barcode: 'POST003' },
    { name: 'Helado 2 bolas', description: 'Helado artesanal', category: 'Postres', salePrice: 3.50, costPrice: 1.40, stock: 0, minStock: 0, barcode: 'POST004' },
    
    // Panadería
    { name: 'Croissant', description: 'Croissant de mantequilla', category: 'Panadería', salePrice: 2.50, costPrice: 0.90, stock: 24, minStock: 6, barcode: 'PAN001' },
    { name: 'Donut Glaseada', description: 'Dona con glaseado', category: 'Panadería', salePrice: 1.80, costPrice: 0.70, stock: 32, minStock: 8, barcode: 'PAN002' },
    { name: 'Muffin Arándanos', description: 'Panqué con arándanos', category: 'Panadería', salePrice: 2.80, costPrice: 1.10, stock: 18, minStock: 6, barcode: 'PAN003' },
    { name: 'Bagel', description: 'Pan tipo bagel', category: 'Panadería', salePrice: 2.20, costPrice: 0.80, stock: 28, minStock: 8, barcode: 'PAN004' },
  ],
  
  pharma: [
    // Medicamentos
    { name: 'Paracetamol 500mg x20', description: 'Analgésico y antipirético', category: 'Medicamentos', salePrice: 3.50, costPrice: 2.20, stock: 48, minStock: 15, barcode: '7501000201010' },
    { name: 'Ibuprofeno 400mg x24', description: 'Antiinflamatorio', category: 'Medicamentos', salePrice: 5.80, costPrice: 3.80, stock: 42, minStock: 12, barcode: '7501000201011' },
    { name: 'Amoxicilina 500mg x12', description: 'Antibiótico de amplio espectro', category: 'Medicamentos', salePrice: 12.50, costPrice: 8.20, stock: 28, minStock: 8, barcode: '7501000201012' },
    { name: 'Omeprazol 20mg x14', description: 'Inhibidor de bomba de protones', category: 'Medicamentos', salePrice: 8.50, costPrice: 5.40, stock: 35, minStock: 10, barcode: '7501000201013' },
    { name: 'Loratadina 10mg x20', description: 'Antihistamínico', category: 'Medicamentos', salePrice: 4.20, costPrice: 2.60, stock: 52, minStock: 15, barcode: '7501000201014' },
    { name: 'Diclofenaco Gel 60g', description: 'Antiinflamatorio tópico', category: 'Medicamentos', salePrice: 9.80, costPrice: 6.50, stock: 24, minStock: 8, barcode: '7501000201015' },
    { name: 'Jarabe para la Tos 120ml', description: 'Expectorante', category: 'Medicamentos', salePrice: 6.50, costPrice: 4.00, stock: 31, minStock: 10, barcode: '7501000201016' },
    
    // Cuidado Personal
    { name: 'Shampoo Anticaspa 400ml', description: 'Shampoo dermatológico', category: 'Cuidado Personal', salePrice: 8.50, costPrice: 5.40, stock: 28, minStock: 8, barcode: '7501000202010' },
    { name: 'Crema Hidratante 200ml', description: 'Crema para piel seca', category: 'Cuidado Personal', salePrice: 12.50, costPrice: 8.00, stock: 22, minStock: 6, barcode: '7501000202011' },
    { name: 'Desodorante Spray 150ml', description: 'Protección 48h', category: 'Cuidado Personal', salePrice: 4.80, costPrice: 3.00, stock: 45, minStock: 12, barcode: '7501000202012' },
    { name: 'Bloqueador Solar FPS50 120ml', description: 'Protección UVA/UVB', category: 'Cuidado Personal', salePrice: 15.50, costPrice: 10.20, stock: 18, minStock: 6, barcode: '7501000202013' },
    { name: 'Pasta Dental 150g', description: 'Protección total', category: 'Cuidado Personal', salePrice: 3.80, costPrice: 2.30, stock: 56, minStock: 15, barcode: '7501000202014' },
    
    // Higiene
    { name: 'Toallas Femeninas x16', description: 'Toallas con alas', category: 'Higiene', salePrice: 4.50, costPrice: 2.80, stock: 38, minStock: 12, barcode: '7501000203010' },
    { name: 'Pañales Bebé Talla M x30', description: 'Pañales ultra absorbentes', category: 'Higiene', salePrice: 18.50, costPrice: 12.50, stock: 24, minStock: 6, barcode: '7501000203011' },
    { name: 'Toallitas Húmedas x80', description: 'Toallitas antibacteriales', category: 'Higiene', salePrice: 3.50, costPrice: 2.10, stock: 42, minStock: 12, barcode: '7501000203012' },
    { name: 'Gel Antibacterial 500ml', description: 'Alcohol en gel 70%', category: 'Higiene', salePrice: 5.50, costPrice: 3.40, stock: 48, minStock: 12, barcode: '7501000203013' },
    
    // Primeros Auxilios
    { name: 'Vendas Elásticas 10cm', description: 'Vendaje de compresión', category: 'Primeros Auxilios', salePrice: 4.20, costPrice: 2.60, stock: 32, minStock: 10, barcode: '7501000204010' },
    { name: 'Alcohol 96° 250ml', description: 'Alcohol antiséptico', category: 'Primeros Auxilios', salePrice: 2.80, costPrice: 1.60, stock: 45, minStock: 12, barcode: '7501000204011' },
    { name: 'Curitas Adhesivas x40', description: 'Apósitos variados', category: 'Primeros Auxilios', salePrice: 3.50, costPrice: 2.10, stock: 52, minStock: 15, barcode: '7501000204012' },
    { name: 'Termómetro Digital', description: 'Termómetro clínico', category: 'Primeros Auxilios', salePrice: 12.00, costPrice: 7.50, stock: 15, minStock: 5, barcode: '7501000204013' },
    
    // Vitaminas
    { name: 'Vitamina C 1000mg x30', description: 'Suplemento vitamínico', category: 'Vitaminas', salePrice: 8.50, costPrice: 5.20, stock: 38, minStock: 10, barcode: '7501000205010' },
    { name: 'Multivitamínico x60', description: 'Complejo vitamínico', category: 'Vitaminas', salePrice: 15.50, costPrice: 10.00, stock: 28, minStock: 8, barcode: '7501000205011' },
    { name: 'Calcio + Vitamina D x30', description: 'Salud ósea', category: 'Vitaminas', salePrice: 12.50, costPrice: 8.00, stock: 32, minStock: 8, barcode: '7501000205012' },
    { name: 'Omega 3 x60 cápsulas', description: 'Ácidos grasos esenciales', category: 'Vitaminas', salePrice: 18.50, costPrice: 12.00, stock: 22, minStock: 6, barcode: '7501000205013' },
  ],
  
  boutique: [
    // Ropa Dama
    { name: 'Blusa Casual Talla M', description: 'Blusa de algodón', category: 'Ropa Dama', salePrice: 28.50, costPrice: 15.00, stock: 8, minStock: 2, barcode: 'DAMA001M' },
    { name: 'Blusa Casual Talla L', description: 'Blusa de algodón', category: 'Ropa Dama', salePrice: 28.50, costPrice: 15.00, stock: 6, minStock: 2, barcode: 'DAMA001L' },
    { name: 'Pantalón Mezclilla Talla 28', description: 'Jeans ajustados', category: 'Ropa Dama', salePrice: 45.00, costPrice: 25.00, stock: 5, minStock: 2, barcode: 'DAMA00228' },
    { name: 'Pantalón Mezclilla Talla 30', description: 'Jeans ajustados', category: 'Ropa Dama', salePrice: 45.00, costPrice: 25.00, stock: 4, minStock: 2, barcode: 'DAMA00230' },
    { name: 'Vestido Verano Talla S', description: 'Vestido floral', category: 'Ropa Dama', salePrice: 52.00, costPrice: 28.00, stock: 6, minStock: 2, barcode: 'DAMA003S' },
    { name: 'Vestido Verano Talla M', description: 'Vestido floral', category: 'Ropa Dama', salePrice: 52.00, costPrice: 28.00, stock: 7, minStock: 2, barcode: 'DAMA003M' },
    { name: 'Suéter Cuello V Talla M', description: 'Suéter de lana', category: 'Ropa Dama', salePrice: 38.50, costPrice: 20.00, stock: 5, minStock: 2, barcode: 'DAMA004M' },
    
    // Ropa Caballero
    { name: 'Camisa Formal Talla M', description: 'Camisa de vestir blanca', category: 'Ropa Caballero', salePrice: 32.00, costPrice: 18.00, stock: 7, minStock: 2, barcode: 'CAB001M' },
    { name: 'Camisa Formal Talla L', description: 'Camisa de vestir blanca', category: 'Ropa Caballero', salePrice: 32.00, costPrice: 18.00, stock: 6, minStock: 2, barcode: 'CAB001L' },
    { name: 'Pantalón Formal Talla 32', description: 'Pantalón de vestir negro', category: 'Ropa Caballero', salePrice: 48.00, costPrice: 26.00, stock: 5, minStock: 2, barcode: 'CAB00232' },
    { name: 'Pantalón Formal Talla 34', description: 'Pantalón de vestir negro', category: 'Ropa Caballero', salePrice: 48.00, costPrice: 26.00, stock: 4, minStock: 2, barcode: 'CAB00234' },
    { name: 'Playera Polo Talla L', description: 'Polo de algodón', category: 'Ropa Caballero', salePrice: 25.00, costPrice: 14.00, stock: 9, minStock: 3, barcode: 'CAB003L' },
    { name: 'Jeans Clásicos Talla 32', description: 'Mezclilla azul', category: 'Ropa Caballero', salePrice: 42.00, costPrice: 24.00, stock: 6, minStock: 2, barcode: 'CAB00432' },
    
    // Calzado
    { name: 'Tenis Deportivos Talla 7', description: 'Tenis running', category: 'Calzado', salePrice: 65.00, costPrice: 38.00, stock: 4, minStock: 1, barcode: 'CAL0017' },
    { name: 'Tenis Deportivos Talla 8', description: 'Tenis running', category: 'Calzado', salePrice: 65.00, costPrice: 38.00, stock: 5, minStock: 1, barcode: 'CAL0018' },
    { name: 'Tenis Deportivos Talla 9', description: 'Tenis running', category: 'Calzado', salePrice: 65.00, costPrice: 38.00, stock: 3, minStock: 1, barcode: 'CAL0019' },
    { name: 'Zapatillas Dama Talla 6', description: 'Zapatillas casuales', category: 'Calzado', salePrice: 48.00, costPrice: 28.00, stock: 5, minStock: 2, barcode: 'CAL0026' },
    { name: 'Zapatillas Dama Talla 7', description: 'Zapatillas casuales', category: 'Calzado', salePrice: 48.00, costPrice: 28.00, stock: 4, minStock: 2, barcode: 'CAL0027' },
    { name: 'Botas Casual Talla 8', description: 'Botas de cuero', category: 'Calzado', salePrice: 85.00, costPrice: 50.00, stock: 3, minStock: 1, barcode: 'CAL0038' },
    
    // Accesorios
    { name: 'Bolsa de Mano Cuero', description: 'Bolsa estilo tote', category: 'Accesorios', salePrice: 55.00, costPrice: 32.00, stock: 6, minStock: 2, barcode: 'ACC001' },
    { name: 'Cinturón Piel Café', description: 'Cinturón de piel genuina', category: 'Accesorios', salePrice: 28.00, costPrice: 16.00, stock: 8, minStock: 3, barcode: 'ACC002' },
    { name: 'Gorra Deportiva', description: 'Gorra ajustable', category: 'Accesorios', salePrice: 18.50, costPrice: 10.00, stock: 12, minStock: 4, barcode: 'ACC003' },
    { name: 'Bufanda Lana', description: 'Bufanda tejida', category: 'Accesorios', salePrice: 22.00, costPrice: 12.00, stock: 9, minStock: 3, barcode: 'ACC004' },
    { name: 'Gafas de Sol', description: 'Lentes UV400', category: 'Accesorios', salePrice: 32.00, costPrice: 18.00, stock: 7, minStock: 2, barcode: 'ACC005' },
    { name: 'Cartera Piel', description: 'Cartera para dama', category: 'Accesorios', salePrice: 24.00, costPrice: 14.00, stock: 11, minStock: 3, barcode: 'ACC006' },
    
    // Temporada
    { name: 'Abrigo Invierno Talla M', description: 'Abrigo térmico', category: 'Temporada', salePrice: 95.00, costPrice: 55.00, stock: 4, minStock: 1, barcode: 'TEMP001M' },
    { name: 'Traje de Baño Talla M', description: 'Bikini dos piezas', category: 'Temporada', salePrice: 38.00, costPrice: 22.00, stock: 6, minStock: 2, barcode: 'TEMP002M' },
    { name: 'Short Playa Talla L', description: 'Short de baño', category: 'Temporada', salePrice: 28.00, costPrice: 16.00, stock: 8, minStock: 2, barcode: 'TEMP003L' },
  ]
};

// Generar clientes de demostración
export const generateDemoCustomers = (): Customer[] => {
  const customers: Customer[] = [
    { id: generateId('cust'), name: 'María García Rodríguez', taxId: 'GARM850315ABC', email: 'maria.garcia@email.com', phone: '5551234567', createdAt: randomDate(90) },
    { id: generateId('cust'), name: 'Juan Carlos Pérez López', taxId: 'PELJ780922XYZ', email: 'juan.perez@email.com', phone: '5552345678', createdAt: randomDate(90) },
    { id: generateId('cust'), name: 'Ana Sofía Martínez Sánchez', taxId: 'MASA920405DEF', email: 'ana.martinez@email.com', phone: '5553456789', createdAt: randomDate(90) },
    { id: generateId('cust'), name: 'Carlos Eduardo Hernández', taxId: 'HECC871120GHI', email: 'carlos.hernandez@email.com', phone: '5554567890', createdAt: randomDate(90) },
    { id: generateId('cust'), name: 'Laura Patricia González', taxId: 'GOPL900618JKL', email: 'laura.gonzalez@email.com', phone: '5555678901', createdAt: randomDate(90) },
    { id: generateId('cust'), name: 'Roberto Jiménez Torres', taxId: 'JITR840825MNO', email: 'roberto.jimenez@email.com', phone: '5556789012', createdAt: randomDate(90) },
    { id: generateId('cust'), name: 'Patricia Ramírez Castro', taxId: 'RACP881210PQR', email: 'patricia.ramirez@email.com', phone: '5557890123', createdAt: randomDate(90) },
    { id: generateId('cust'), name: 'Miguel Ángel Flores', taxId: 'FOAM910503STU', email: 'miguel.flores@email.com', phone: '5558901234', createdAt: randomDate(90) },
    { id: generateId('cust'), name: 'Gabriela Vargas Méndez', taxId: 'VAMG930728VWX', email: 'gabriela.vargas@email.com', phone: '5559012345', createdAt: randomDate(90) },
    { id: generateId('cust'), name: 'Fernando Cruz Morales', taxId: 'CUMF860412YZA', email: 'fernando.cruz@email.com', phone: '5550123456', createdAt: randomDate(90) },
  ];
  
  return customers;
};

// Generar cupones de demostración
export const generateDemoCoupons = (): Coupon[] => {
  const today = new Date();
  const startDate = new Date(today);
  startDate.setMonth(startDate.getMonth() - 2);
  const endDate = new Date(today);
  endDate.setMonth(endDate.getMonth() + 3);
  
  return [
    { id: generateId('coup'), code: 'BIENVENIDA10', type: 'percent', value: 10, startDate: startDate.toISOString().split('T')[0], endDate: endDate.toISOString().split('T')[0], isActive: true, minPurchase: 20 },
    { id: generateId('coup'), code: 'AHORRO5', type: 'fixed', value: 5.00, startDate: startDate.toISOString().split('T')[0], endDate: endDate.toISOString().split('T')[0], isActive: true },
    { id: generateId('coup'), code: 'CLIENTE15', type: 'percent', value: 15, startDate: startDate.toISOString().split('T')[0], endDate: endDate.toISOString().split('T')[0], isActive: true, minPurchase: 50 },
    { id: generateId('coup'), code: 'ESPECIAL20', type: 'percent', value: 20, startDate: startDate.toISOString().split('T')[0], endDate: endDate.toISOString().split('T')[0], isActive: false, minPurchase: 100 },
  ];
};

export type ArchetypeId = 'retail' | 'food' | 'pharma' | 'boutique';
