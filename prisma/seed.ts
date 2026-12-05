import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  await prisma.detallePedido.deleteMany();
  await prisma.pedido.deleteMany();
  await prisma.producto.deleteMany();
  await prisma.reglaCompatibilidad.deleteMany();

  const productos = [
    { codigoInterno: 'SSD512', codigoDeltron: 'SSD512GTFG50PC4', nombre: 'SSD NVMe 512 GB', categoria: 'Almacenamiento', margen: 15, costoNeto: 310.26, ventaNeta: 365.01, precioFinal: 430.72, stockTrujillo: 9, activoEnCatalogo: true, interfaz: 'PCIe NVMe', formato: 'M.2 2280', garantiaMeses: 36 },
    { codigoInterno: 'SSD1TB', codigoDeltron: 'SSDKTSNV3M1000', nombre: 'SSD NVMe 1 TB Kingston NV3', categoria: 'Almacenamiento', margen: 15, costoNeto: 492.09, ventaNeta: 578.93, precioFinal: 683.14, stockTrujillo: 12, activoEnCatalogo: true, interfaz: 'PCIe NVMe', formato: 'M.2 2280', garantiaMeses: 36 },
    { codigoInterno: 'RAM8D', codigoDeltron: 'ME8GHSARB32UND4', nombre: 'RAM DDR4 DIMM 8 GB', categoria: 'Componentes', margen: 12, costoNeto: 224.23, ventaNeta: 254.81, precioFinal: 300.67, stockTrujillo: 7, activoEnCatalogo: true, interfaz: 'DDR4', formato: 'DIMM PC', garantiaMeses: 36 },
    { codigoInterno: 'RAM16D', codigoDeltron: 'ME16HSARB32UND4', nombre: 'RAM DDR4 DIMM 16 GB', categoria: 'Componentes', margen: 12, costoNeto: 407.98, ventaNeta: 463.62, precioFinal: 547.07, stockTrujillo: 5, activoEnCatalogo: true, interfaz: 'DDR4', formato: 'DIMM PC', garantiaMeses: 36 },
    { codigoInterno: 'RAM8S*', codigoDeltron: null, nombre: 'RAM DDR4 SODIMM 8 GB (Sin proveedor)', categoria: 'Componentes', margen: 25, costoNeto: 67.50, ventaNeta: 90.00, precioFinal: 106.20, stockTrujillo: 0, activoEnCatalogo: false, interfaz: 'DDR4', formato: 'SODIMM Laptop', garantiaMeses: 12 },
    { codigoInterno: 'RAM16S*', codigoDeltron: null, nombre: 'RAM DDR4 SODIMM 16 GB (Sin proveedor)', categoria: 'Componentes', margen: 25, costoNeto: 127.50, ventaNeta: 170.00, precioFinal: 200.60, stockTrujillo: 0, activoEnCatalogo: false, interfaz: 'DDR4', formato: 'SODIMM Laptop', garantiaMeses: 12 },
    { codigoInterno: 'MOUCAB', codigoDeltron: 'MSCPKTE1226S', nombre: 'Mouse alámbrico', categoria: 'Periféricos', margen: 30, costoNeto: 9.42, ventaNeta: 13.46, precioFinal: 15.89, stockTrujillo: 20, activoEnCatalogo: true, interfaz: 'USB-A', formato: 'Estándar', garantiaMeses: 12 },
    { codigoInterno: 'MOUINA', codigoDeltron: 'MSWBKTE1236S', nombre: 'Mouse inalámbrico', categoria: 'Periféricos', margen: 30, costoNeto: 34.55, ventaNeta: 49.36, precioFinal: 58.24, stockTrujillo: 15, activoEnCatalogo: true, interfaz: 'USB 2.4GHz', formato: 'Compacto', garantiaMeses: 12 },
    { codigoInterno: 'TECOFI', codigoDeltron: 'KBLEN4X31R64500', nombre: 'Combo teclado y mouse de oficina', categoria: 'Periféricos', margen: 30, costoNeto: 86.90, ventaNeta: 124.14, precioFinal: 146.49, stockTrujillo: 8, activoEnCatalogo: true, interfaz: 'USB', formato: 'Completo', garantiaMeses: 12 },
    { codigoInterno: 'TECMEC', codigoDeltron: 'KBCBKTE4068G', nombre: 'Teclado mecánico básico', categoria: 'Periféricos', margen: 30, costoNeto: 55.84, ventaNeta: 79.77, precioFinal: 94.13, stockTrujillo: 6, activoEnCatalogo: true, interfaz: 'USB', formato: 'TKL / Compacto', garantiaMeses: 12 },
    { codigoInterno: 'AUDUSB', codigoDeltron: 'MMSHTE80720WBK', nombre: 'Audífonos inalámbricos', categoria: 'Periféricos', margen: 30, costoNeto: 82.36, ventaNeta: 117.66, precioFinal: 138.84, stockTrujillo: 4, activoEnCatalogo: true, interfaz: 'Bluetooth / USB', formato: 'Diadema', garantiaMeses: 12 },
    { codigoInterno: 'WEBFHD', codigoDeltron: 'MMTE9073N', nombre: 'Webcam 4K', categoria: 'Periféricos', margen: 30, costoNeto: 90.74, ventaNeta: 129.62, precioFinal: 152.96, stockTrujillo: 2, activoEnCatalogo: true, interfaz: 'USB', formato: 'Clip Monitor', garantiaMeses: 12 },
    { codigoInterno: 'MON24', codigoDeltron: 'MON238FADV2457S', nombre: 'Monitor de 24 pulgadas', categoria: 'Periféricos', margen: 30, costoNeto: 345.51, ventaNeta: 493.58, precioFinal: 582.43, stockTrujillo: 5, activoEnCatalogo: true, interfaz: 'HDMI / VGA', formato: '23.8" IPS', garantiaMeses: 24 },
    { codigoInterno: 'WIFIUSB', codigoDeltron: 'ADUSBAC13U', nombre: 'Adaptador Wi-Fi USB', categoria: 'Redes', margen: 25, costoNeto: 47.71, ventaNeta: 63.62, precioFinal: 75.07, stockTrujillo: 11, activoEnCatalogo: true, interfaz: 'USB 3.0', formato: 'Dual Band AC1300', garantiaMeses: 12 },
    { codigoInterno: 'ROUTER', codigoDeltron: 'NWDLM30', nombre: 'Router Wi-Fi 6', categoria: 'Redes', margen: 25, costoNeto: 158.80, ventaNeta: 211.73, precioFinal: 249.84, stockTrujillo: 6, activoEnCatalogo: true, interfaz: 'Wi-Fi 6 AX3000', formato: '4 Antenas', garantiaMeses: 24 },
    { codigoInterno: 'HUBUSB', codigoDeltron: 'ACCTE7134N', nombre: 'Hub USB-C', categoria: 'Cables y adaptadores', margen: 40, costoNeto: 73.64, ventaNeta: 122.73, precioFinal: 144.82, stockTrujillo: 10, activoEnCatalogo: true, interfaz: 'USB-C', formato: 'Multipuerto', garantiaMeses: 12 },
    { codigoInterno: 'HDMI*', codigoDeltron: null, nombre: 'Cable HDMI (Sin proveedor)', categoria: 'Cables y adaptadores', margen: 25, costoNeto: 30.00, ventaNeta: 40.00, precioFinal: 47.20, stockTrujillo: 0, activoEnCatalogo: false, interfaz: 'HDMI', formato: '1.8m', garantiaMeses: 6 },
    { codigoInterno: 'DP*', codigoDeltron: null, nombre: 'Cable DisplayPort (Sin proveedor)', categoria: 'Cables y adaptadores', margen: 25, costoNeto: 45.00, ventaNeta: 60.00, precioFinal: 70.80, stockTrujillo: 0, activoEnCatalogo: false, interfaz: 'DisplayPort', formato: '1.8m', garantiaMeses: 6 },
    { codigoInterno: 'USB64*', codigoDeltron: null, nombre: 'Memoria USB de 64 GB (Sin proveedor)', categoria: 'Almacenamiento', margen: 25, costoNeto: 37.50, ventaNeta: 50.00, precioFinal: 59.00, stockTrujillo: 0, activoEnCatalogo: false, interfaz: 'USB 3.2', formato: 'Pendrive', garantiaMeses: 12 },
    { codigoInterno: 'PAD*', codigoDeltron: null, nombre: 'Mouse pad (Sin proveedor)', categoria: 'Periféricos', margen: 25, costoNeto: 22.50, ventaNeta: 30.00, precioFinal: 35.40, stockTrujillo: 0, activoEnCatalogo: false, interfaz: 'N/A', formato: 'Estándar', garantiaMeses: 6 },
  ];

  for (const prod of productos) {
    await prisma.producto.create({ data: prod });
  }

  await prisma.reglaCompatibilidad.createMany({
    data: [
      { modeloEquipo: 'Lenovo IdeaPad 3', tipoComponente: 'Almacenamiento', interfazSoportada: 'PCIe NVMe', formatoSoportado: 'M.2 2280', observacion: 'Compatible directo con SSD NVMe M.2 2280 (512 GB y 1 TB).' },
      { modeloEquipo: 'HP Pavilion 15', tipoComponente: 'Almacenamiento', interfazSoportada: 'PCIe NVMe', formatoSoportado: 'M.2 2280', observacion: 'Compatible directo con SSD NVMe M.2 2280.' },
      { modeloEquipo: 'Placa Madre B450M / B550M', tipoComponente: 'Componentes', interfazSoportada: 'DDR4', formatoSoportado: 'DIMM PC', observacion: 'Compatible con memorias RAM DDR4 DIMM de escritorio (8 GB y 16 GB).' },
      { modeloEquipo: 'Laptop antigua DDR3 (2014)', tipoComponente: 'Almacenamiento', interfazSoportada: 'SATA 2.5"', formatoSoportado: '2.5 pulgadas', observacion: 'Incompatible con SSD NVMe M.2; requiere disco SATA 2.5" (consultar por WhatsApp).' },
    ],
  });

  console.log('Seed completado: 20 productos de Deltron y 4 reglas de compatibilidad cargados.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });