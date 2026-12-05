import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const pedidos = await prisma.pedido.findMany({
    include: {
      detalles: {
        include: { producto: true },
      },
    },
    orderBy: { creadoEn: 'desc' },
  });

  const formateados = pedidos.map((ped) => ({
    ...ped,
    subtotalNeto: Number(ped.subtotalNeto),
    igvTotal: Number(ped.igvTotal),
    costoEnvioFinal: Number(ped.costoEnvioFinal),
    costoInstalacionFinal: Number(ped.costoInstalacionFinal),
    totalPagado: Number(ped.totalPagado),
  }));

  return NextResponse.json(formateados);
}

export async function POST(request: Request) {
  const body = await request.json();
  const {
    clienteNombre,
    clienteTelefono,
    clienteEmail,
    zonaEntrega,
    tipoComprobante,
    documentoCliente,
    promesaEntrega,
    requiereInstalacion,
    canalOrigen,
    items, // [{ codigoInterno, cantidad }]
    escenarioPasarela, // 'APROBADO' | 'RECHAZADO' | 'SIN_STOCK_PROVEEDOR'
  } = body;

  if (!items || items.length === 0) {
    return NextResponse.json({ error: 'El carrito está vacío' }, { status: 400 });
  }

  // 1. Validación de precios y stock real desde servidor (seguridad)
  let subtotalNeto = 0;
  const itemsValidados: { productoId: number; cantidad: number; precioUnitario: number; nombre: string }[] = [];

  for (const item of items) {
    const prod = await prisma.producto.findUnique({
      where: { codigoInterno: item.codigoInterno },
    });
    if (!prod || !prod.activoEnCatalogo) {
      return NextResponse.json({ error: `Producto ${item.codigoInterno} no disponible` }, { status: 400 });
    }
    subtotalNeto += Number(prod.ventaNeta) * item.cantidad;
    itemsValidados.push({
      productoId: prod.id,
      cantidad: item.cantidad,
      precioUnitario: Number(prod.precioFinal),
      nombre: prod.nombre,
    });
  }

  // Regla Tabla 10: Cargo de reparto S/ 8.00 netos si pedido < S/ 400.00 netos
  const envioNeto = subtotalNeto < 400 ? 8.0 : 0.0;
  // Regla Tabla 10: Instalación opcional S/ 40.00 netos
  const instalacionNeto = requiereInstalacion ? 40.0 : 0.0;

  const baseImponible = subtotalNeto + envioNeto + instalacionNeto;
  const igvTotal = Number((baseImponible * 0.18).toFixed(2));
  const totalPagado = Number((baseImponible + igvTotal).toFixed(2));

  // Escenario 1: Pago rechazado por pasarela
  if (escenarioPasarela === 'RECHAZADO') {
    await prisma.eventoAnalitica.create({
      data: {
        nombre: 'payment_failed',
        detalle: `Pago rechazado en pasarela por S/ ${totalPagado}`,
        valorPen: totalPagado,
      },
    });
    return NextResponse.json(
      { ok: false, mensaje: 'Pago rechazado por la pasarela simulada. No se generó cobro ni orden.' },
      { status: 402 }
    );
  }

  const codigoPedido = `ORI-${Math.floor(1000 + Math.random() * 9000)}`;

  // Escenario 2: Cliente paga, pero al consultar Deltron se agotó el stock -> Reembolso automático
  if (escenarioPasarela === 'SIN_STOCK_PROVEEDOR') {
    const pedidoReembolsado = await prisma.pedido.create({
      data: {
        codigoPedido,
        clienteNombre,
        clienteTelefono,
        clienteEmail,
        zonaEntrega,
        tipoComprobante: tipoComprobante || 'BOLETA',
        documentoCliente: documentoCliente || '',
        promesaEntrega,
        requiereInstalacion: Boolean(requiereInstalacion),
        subtotalNeto,
        igvTotal,
        costoEnvioFinal: Number((envioNeto * 1.18).toFixed(2)),
        costoInstalacionFinal: Number((instalacionNeto * 1.18).toFixed(2)),
        totalPagado,
        estado: 'CANCELADO_REEMBOLSADO',
        canalOrigen: canalOrigen || 'DIRECTO',
        detalles: {
          create: itemsValidados.map((i) => ({
            productoId: i.productoId,
            cantidad: i.cantidad,
            precioUnitario: i.precioUnitario,
          })),
        },
      },
    });

    await prisma.eventoAnalitica.create({
      data: {
        nombre: 'refund',
        detalle: `Pedido ${codigoPedido} reembolsado en <24h por quiebre de stock en Deltron`,
        valorPen: totalPagado,
      },
    });

    return NextResponse.json({
      ok: true,
      reembolsado: true,
      mensaje: `Quiebre de stock detectado en Deltron al comprar. Orden ${codigoPedido} marcada como CANCELADO_REEMBOLSADO y reembolso emitido.`,
      pedido: pedidoReembolsado,
    });
  }

  // Escenario 3: Pago aprobado y confirmado por pasarela
  const nuevoPedido = await prisma.pedido.create({
    data: {
      codigoPedido,
      clienteNombre,
      clienteTelefono,
      clienteEmail,
      zonaEntrega,
      tipoComprobante: tipoComprobante || 'BOLETA',
      documentoCliente: documentoCliente || '',
      promesaEntrega,
      requiereInstalacion: Boolean(requiereInstalacion),
      subtotalNeto,
      igvTotal,
      costoEnvioFinal: Number((envioNeto * 1.18).toFixed(2)),
      costoInstalacionFinal: Number((instalacionNeto * 1.18).toFixed(2)),
      totalPagado,
      estado: 'PAGADO',
      canalOrigen: canalOrigen || 'DIRECTO',
      detalles: {
        create: itemsValidados.map((i) => ({
          productoId: i.productoId,
          cantidad: i.cantidad,
          precioUnitario: i.precioUnitario,
        })),
      },
    },
  });

  // Descontar stock simulado de Deltron Trujillo
  for (const item of items) {
    await prisma.producto.update({
      where: { codigoInterno: item.codigoInterno },
      data: { stockTrujillo: { decrement: item.cantidad } },
    });
  }

  // Registrar eventos GA4 de la Tabla 15
  await prisma.eventoAnalitica.create({
    data: {
      nombre: 'purchase',
      detalle: `transaction_id=${codigoPedido} | currency=PEN | tax=${igvTotal} | shipping=${(envioNeto * 1.18).toFixed(2)}`,
      valorPen: subtotalNeto,
    },
  });

  if (requiereInstalacion) {
    await prisma.eventoAnalitica.create({
      data: {
        nombre: 'solicitar_instalacion',
        detalle: `Servicio de instalación añadido al pedido ${codigoPedido}`,
        valorPen: 40.0,
      },
    });
  }

  return NextResponse.json({
    ok: true,
    mensaje: `Pago confirmado por pasarela. Pedido ${codigoPedido} creado y listo para compra en Deltron.`,
    pedido: nuevoPedido,
  });
}

// Actualizar estado logístico en el Panel Interno (Tabla 9 y Anexo C.4)
export async function PATCH(request: Request) {
  const { codigoPedido, nuevoEstado, numeroSerieVerificado } = await request.json();

  const actualizado = await prisma.pedido.update({
    where: { codigoPedido },
    data: {
      estado: nuevoEstado,
      ...(numeroSerieVerificado ? { numeroSerieVerificado } : {}),
    },
  });

  return NextResponse.json({ ok: true, pedido: actualizado });
}