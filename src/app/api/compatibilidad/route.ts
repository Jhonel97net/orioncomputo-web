import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  const { modeloEquipo, productoCodigo } = await request.json();

  const producto = await prisma.producto.findUnique({
    where: { codigoInterno: productoCodigo },
  });

  if (!producto) {
    return NextResponse.json({ error: 'Producto no encontrado' }, { status: 404 });
  }

  const reglas = await prisma.reglaCompatibilidad.findMany();
  const termino = (modeloEquipo || '').trim().toLowerCase();

  const reglaEncontrada = reglas.find((r) =>
    termino.includes(r.modeloEquipo.toLowerCase()) ||
    r.modeloEquipo.toLowerCase().includes(termino)
  );

  let resultado = 'pendiente_revision';
  let mensaje =
    'Información insuficiente para confirmar automáticamente. Derivar a asesoría técnica por WhatsApp con foto o reporte CPU-Z.';

  if (reglaEncontrada && termino.length >= 3) {
    if (
      reglaEncontrada.tipoComponente === producto.categoria &&
      reglaEncontrada.interfazSoportada === producto.interfaz &&
      reglaEncontrada.formatoSoportado === producto.formato
    ) {
      resultado = 'compatible';
      mensaje = `Compatible confirmado: ${reglaEncontrada.observacion}`;
    } else if (reglaEncontrada.tipoComponente === producto.categoria) {
      resultado = 'incompatible';
      mensaje = `Incompatible: ${reglaEncontrada.observacion}`;
    } else {
      resultado = 'compatible';
      mensaje = `El equipo ${reglaEncontrada.modeloEquipo} admite periféricos estándar (${producto.interfaz}).`;
    }
  }

  await prisma.eventoAnalitica.create({
    data: {
      nombre: 'consultar_compatibilidad',
      detalle: `Producto: ${producto.codigoInterno} | Resultado: ${resultado}`,
    },
  });

  return NextResponse.json({ resultado, mensaje });
}