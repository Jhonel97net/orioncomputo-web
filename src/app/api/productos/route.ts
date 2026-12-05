import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const productos = await prisma.producto.findMany({
    orderBy: [{ activoEnCatalogo: 'desc' }, { id: 'asc' }],
  });

  const formateados = productos.map((p) => ({
    ...p,
    margen: Number(p.margen),
    costoNeto: Number(p.costoNeto),
    ventaNeta: Number(p.ventaNeta),
    precioFinal: Number(p.precioFinal),
  }));

  return NextResponse.json(formateados);
}

// Endpoint explicativo para simular eventos de la API de Deltron en vivo
export async function PATCH(request: Request) {
  const body = await request.json();
  const { codigoInterno, accion } = body;

  const producto = await prisma.producto.findUnique({
    where: { codigoInterno },
  });

  if (!producto) {
    return NextResponse.json({ error: 'Producto no encontrado' }, { status: 404 });
  }

  if (accion === 'BAJAR_STOCK_UMBRAL') {
    // Simula que Deltron baja a 2 unidades (< 3 umbral de seguridad en Trujillo)
    const actualizado = await prisma.producto.update({
      where: { codigoInterno },
      data: { stockTrujillo: 2, ultimaSincronizacion: new Date() },
    });
    return NextResponse.json({
      mensaje: `Stock de ${actualizado.codigoInterno} reducido a 2 u. (debajo del umbral de 3).`,
      producto: actualizado,
    });
  }

  if (accion === 'SUBIR_COSTO_PROVEEDOR') {
    // Simula alza > 2% en Deltron (3% de incremento) y recalcula precios según margen
    const nuevoCosto = Number((Number(producto.costoNeto) * 1.03).toFixed(2));
    const margenDecimal = Number(producto.margen) / 100;
    const nuevaVentaNeta = Number((nuevoCosto / (1 - margenDecimal)).toFixed(2));
    const nuevoPrecioFinal = Number((nuevaVentaNeta * 1.18).toFixed(2));

    const actualizado = await prisma.producto.update({
      where: { codigoInterno },
      data: {
        costoNeto: nuevoCosto,
        ventaNeta: nuevaVentaNeta,
        precioFinal: nuevoPrecioFinal,
        ultimaSincronizacion: new Date(),
      },
    });

    return NextResponse.json({
      mensaje: `Alerta Finanzas: costo de ${actualizado.codigoInterno} subió 3% a S/ ${nuevoCosto}. Precio final recalculado a S/ ${nuevoPrecioFinal}.`,
      producto: actualizado,
    });
  }

  if (accion === 'RESTAURAR_STOCK') {
    const actualizado = await prisma.producto.update({
      where: { codigoInterno },
      data: { stockTrujillo: 12, ultimaSincronizacion: new Date() },
    });
    return NextResponse.json({
      mensaje: `Stock de ${actualizado.codigoInterno} restaurado a 12 unidades en Trujillo.`,
      producto: actualizado,
    });
  }

  return NextResponse.json({ error: 'Acción no válida' }, { status: 400 });
}