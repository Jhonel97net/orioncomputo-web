import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const eventos = await prisma.eventoAnalitica.findMany({
    orderBy: { creadoEn: 'desc' },
    take: 30,
  });

  const formateados = eventos.map((e) => ({
    ...e,
    valorPen: e.valorPen ? Number(e.valorPen) : null,
  }));

  return NextResponse.json(formateados);
}

export async function POST(request: Request) {
  const { nombre, detalle, valorPen } = await request.json();

  const evento = await prisma.eventoAnalitica.create({
    data: {
      nombre,
      detalle: detalle || '',
      valorPen: valorPen ?? null,
    },
  });

  return NextResponse.json(evento);
}