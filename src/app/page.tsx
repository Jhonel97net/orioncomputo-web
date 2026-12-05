'use client';

import React, { useEffect, useState, useCallback } from 'react';

interface Producto {
  id: number;
  codigoInterno: string;
  codigoDeltron: string | null;
  nombre: string;
  categoria: string;
  margen: number;
  costoNeto: number;
  ventaNeta: number;
  precioFinal: number;
  stockTrujillo: number;
  activoEnCatalogo: boolean;
  interfaz: string | null;
  formato: string | null;
  garantiaMeses: number;
  ultimaSincronizacion: string;
}

interface DetallePedido {
  id: number;
  cantidad: number;
  precioUnitario: number;
  producto: {
    nombre: string;
    codigoInterno: string;
  };
}

interface Pedido {
  id: number;
  codigoPedido: string;
  clienteNombre: string;
  clienteTelefono: string;
  clienteEmail: string;
  zonaEntrega: string;
  tipoComprobante: string;
  documentoCliente: string | null;
  promesaEntrega: string;
  requiereInstalacion: boolean;
  subtotalNeto: number;
  igvTotal: number;
  costoEnvioFinal: number;
  costoInstalacionFinal: number;
  totalPagado: number;
  estado: string;
  numeroSerieVerificado: string | null;
  canalOrigen: string;
  creadoEn: string;
  detalles: DetallePedido[];
}

interface EventoAnalitica {
  id: number;
  nombre: string;
  detalle: string;
  valorPen: number | null;
  creadoEn: string;
}

interface CartItem {
  producto: Producto;
  cantidad: number;
}

export default function OrionComputoApp() {
  const [pestana, setPestana] = useState<'tienda' | 'deltron' | 'intranet' | 'analitica'>('tienda');
  const [productos, setProductos] = useState<Producto[]>([]);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [eventos, setEventos] = useState<EventoAnalitica[]>([]);
  const [cargando, setCargando] = useState(true);

  // Filtros de Tienda
  const [categoriaSel, setCategoriaSel] = useState('Todas');
  const [mostrarInactivos, setMostrarInactivos] = useState(false);

  // Verificador de Compatibilidad
  const [prodCompat, setProdCompat] = useState<Producto | null>(null);
  const [modeloEquipo, setModeloEquipo] = useState('');
  const [resCompat, setResCompat] = useState<{ resultado: string; mensaje: string } | null>(null);

  // Carrito y Checkout
  const [carrito, setCarrito] = useState<CartItem[]>([]);
  const [requiereInstalacion, setRequiereInstalacion] = useState(false);
  const [segundosBloqueo, setSegundosBloqueo] = useState(1800); // 30 minutos
  const [clienteNombre, setClienteNombre] = useState('Carlos Mendoza');
  const [clienteTelefono, setClienteTelefono] = useState('948123456');
  const [clienteEmail, setClienteEmail] = useState('carlos.mendoza@correo.pe');
  const [zonaEntrega, setZonaEntrega] = useState('Trujillo Cercado');
  const [tipoComprobante, setTipoComprobante] = useState('BOLETA');
  const [documentoCliente, setDocumentoCliente] = useState('72458912');
  const [promesaEntrega, setPromesaEntrega] = useState('Hoy antes de las 18:00 (pago antes de 12:00)');
  const [canalOrigen, setCanalOrigen] = useState('BUSQUEDA_PAGADA');
  const [aceptoTerminos, setAceptoTerminos] = useState(true);
  const [mensajeSistema, setMensajeSistema] = useState<{ tipo: 'ok' | 'error' | 'alerta'; texto: string } | null>(null);
  const [mostrarLibroReclamaciones, setMostrarLibroReclamaciones] = useState(false);

  // Portal Interno (RBAC y Logística)
  const [rolActivo, setRolActivo] = useState<'COORDINACION' | 'LOGISTICA' | 'CATALOGO'>('LOGISTICA');
  const [seriesInput, setSeriesInput] = useState<{ [codigo: string]: string }>({});

  const cargarTodo = useCallback(async () => {
    try {
      const [resProd, resPed, resAna] = await Promise.all([
        fetch('/api/productos'),
        fetch('/api/pedidos'),
        fetch('/api/analitica'),
      ]);
      if (resProd.ok) setProductos(await resProd.json());
      if (resPed.ok) setPedidos(await resPed.json());
      if (resAna.ok) setEventos(await resAna.json());
    } catch (err) {
      console.error('Error cargando datos:', err);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarTodo();
  }, [cargarTodo]);

  // Temporizador de bloqueo de precio de 30 min cuando hay items en carrito
  useEffect(() => {
    if (carrito.length === 0) {
      setSegundosBloqueo(1800);
      return;
    }
    const timer = setInterval(() => {
      setSegundosBloqueo((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [carrito.length]);

  const registrarEvento = async (nombre: string, detalle: string, valorPen?: number) => {
    await fetch('/api/analitica', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre, detalle, valorPen }),
    });
    const resAna = await fetch('/api/analitica');
    if (resAna.ok) setEventos(await resAna.json());
  };

  const agregarAlCarrito = async (prod: Producto) => {
    if (!prod.activoEnCatalogo) return;
    setCarrito((prev) => {
      const existe = prev.find((i) => i.producto.codigoInterno === prod.codigoInterno);
      if (existe) {
        return prev.map((i) =>
          i.producto.codigoInterno === prod.codigoInterno ? { ...i, cantidad: i.cantidad + 1 } : i
        );
      }
      return [...prev, { producto: prod, cantidad: 1 }];
    });
    setMensajeSistema({
      tipo: 'ok',
      texto: `Se añadió "${prod.nombre}" al carrito. Precio bloqueado por 30 minutos.`,
    });
    await registrarEvento('add_to_cart', `SKU: ${prod.codigoInterno} (${prod.nombre})`, prod.ventaNeta);
  };

  const cambiarCantidad = (codigoInterno: string, delta: number) => {
    setCarrito((prev) =>
      prev
        .map((i) =>
          i.producto.codigoInterno === codigoInterno ? { ...i, cantidad: i.cantidad + delta } : i
        )
        .filter((i) => i.cantidad > 0)
    );
  };

  const verificarCompatibilidad = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodCompat) return;
    const res = await fetch('/api/compatibilidad', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ modeloEquipo, productoCodigo: prodCompat.codigoInterno }),
    });
    if (res.ok) {
      setResCompat(await res.json());
      const resAna = await fetch('/api/analitica');
      if (resAna.ok) setEventos(await resAna.json());
    }
  };

  // Cálculos del carrito (reglas exactas del Capítulo III y Tabla 10)
  const subtotalNeto = carrito.reduce((acc, i) => acc + i.producto.ventaNeta * i.cantidad, 0);
  const envioNeto = carrito.length > 0 && subtotalNeto < 400 ? 8.0 : 0.0;
  const instalacionNeto = carrito.length > 0 && requiereInstalacion ? 40.0 : 0.0;
  const baseImponible = subtotalNeto + envioNeto + instalacionNeto;
  const igvTotal = Number((baseImponible * 0.18).toFixed(2));
  const totalPagar = Number((baseImponible + igvTotal).toFixed(2));

  const procesarCompra = async (escenarioPasarela: 'APROBADO' | 'RECHAZADO' | 'SIN_STOCK_PROVEEDOR') => {
    if (carrito.length === 0) {
      setMensajeSistema({ tipo: 'error', texto: 'Agrega al menos un producto al carrito.' });
      return;
    }
    if (!aceptoTerminos) {
      setMensajeSistema({
        tipo: 'error',
        texto: 'Debes aceptar las condiciones de compra y política de datos (Ley 29733).',
      });
      return;
    }

    await registrarEvento('begin_checkout', `Inicio pago (${escenarioPasarela}) | Zona: ${zonaEntrega}`, subtotalNeto);

    const res = await fetch('/api/pedidos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clienteNombre,
        clienteTelefono,
        clienteEmail,
        zonaEntrega,
        tipoComprobante,
        documentoCliente,
        promesaEntrega,
        requiereInstalacion,
        canalOrigen,
        items: carrito.map((i) => ({ codigoInterno: i.producto.codigoInterno, cantidad: i.cantidad })),
        escenarioPasarela,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setMensajeSistema({ tipo: 'error', texto: data.mensaje || 'Error al procesar pago.' });
      await cargarTodo();
      return;
    }

    setMensajeSistema({
      tipo: data.reembolsado ? 'alerta' : 'ok',
      texto: data.mensaje,
    });
    setCarrito([]);
    setRequiereInstalacion(false);
    await cargarTodo();
  };

  const simularProveedorDeltron = async (
    codigoInterno: string,
    accion: 'BAJAR_STOCK_UMBRAL' | 'SUBIR_COSTO_PROVEEDOR' | 'RESTAURAR_STOCK'
  ) => {
    const res = await fetch('/api/productos', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codigoInterno, accion }),
    });
    const data = await res.json();
    if (res.ok) {
      setMensajeSistema({
        tipo: accion === 'RESTAURAR_STOCK' ? 'ok' : 'alerta',
        texto: data.mensaje,
      });
      await cargarTodo();
    }
  };

  const avanzarEstadoPedido = async (codigoPedido: string, nuevoEstado: string) => {
    const serie = seriesInput[codigoPedido] || '';
    if (nuevoEstado === 'CONTROL_CALIDAD' && !serie.trim()) {
      setMensajeSistema({
        tipo: 'error',
        texto: 'Anexo C.4: Registra el número de serie y verifica sellos antes de aprobar Control de Calidad.',
      });
      return;
    }

    const res = await fetch('/api/pedidos', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        codigoPedido,
        nuevoEstado,
        ...(serie.trim() ? { numeroSerieVerificado: serie.trim() } : {}),
      }),
    });

    if (res.ok) {
      setMensajeSistema({
        tipo: 'ok',
        texto: `Orden ${codigoPedido} actualizada a estado: ${nuevoEstado}.`,
      });
      await cargarTodo();
    }
  };

  const categorias = ['Todas', 'Almacenamiento', 'Componentes', 'Periféricos', 'Redes', 'Cables y adaptadores'];
  const productosFiltrados = productos.filter((p) => {
    const pasaActivo = mostrarInactivos ? true : p.activoEnCatalogo;
    const pasaCat = categoriaSel === 'Todas' ? true : p.categoria === categoriaSel;
    return pasaActivo && pasaCat;
  });

  const mouseInalambrico = productos.find((p) => p.codigoInterno === 'MOUINA');
  const minutosRestantes = String(Math.floor(segundosBloqueo / 60)).padStart(2, '0');
  const segsRestantes = String(segundosBloqueo % 60).padStart(2, '0');

  // KPIs en vivo calculados desde los pedidos reales de MySQL
  const pedidosPagados = pedidos.filter((p) => p.estado !== 'CANCELADO_REEMBOLSADO');
  const ventasNetasReales = pedidosPagados.reduce((acc, p) => acc + p.subtotalNeto, 0);
  const pedidosConInstalacion = pedidosPagados.filter((p) => p.requiereInstalacion).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* BARRA SUPERIOR DE NAVEGACIÓN */}
      <header className="bg-slate-900 text-white shadow-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-emerald-500 text-slate-950 font-extrabold px-2 py-0.5 rounded text-xs tracking-wider">
                MVP PILOTO TRUJILLO
              </span>
              <h1 className="text-xl font-bold tracking-tight">OrionComputo</h1>
            </div>
            <p className="text-xs text-slate-300">
              E-Commerce B2C bajo pedido · Integración API Deltron · Entrega mismo día (&lt; 12:00)
            </p>
          </div>

          <nav className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setPestana('tienda')}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition ${
                pestana === 'tienda' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              1. Tienda Virtual ({carrito.reduce((a, b) => a + b.cantidad, 0)})
            </button>
            <button
              onClick={() => setPestana('deltron')}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition ${
                pestana === 'deltron' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              2. Simulador API Deltron
            </button>
            <button
              onClick={() => setPestana('intranet')}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition ${
                pestana === 'intranet' ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              3. Panel Logística e Intranet ({pedidos.length})
            </button>
            <button
              onClick={() => setPestana('analitica')}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition ${
                pestana === 'analitica' ? 'bg-purple-400 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              4. Analítica GA4 y KPIs ({eventos.length})
            </button>
          </nav>
        </div>
      </header>

      {/* ALERTA DE SISTEMA EN VIVO */}
      {mensajeSistema && (
        <div className="max-w-7xl mx-auto px-4 pt-4">
          <div
            className={`p-3 rounded-lg border flex items-center justify-between text-sm font-medium ${
              mensajeSistema.tipo === 'ok'
                ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                : mensajeSistema.tipo === 'alerta'
                ? 'bg-amber-50 border-amber-400 text-amber-900'
                : 'bg-rose-50 border-rose-400 text-rose-900'
            }`}
          >
            <span>{mensajeSistema.texto}</span>
            <button
              onClick={() => setMensajeSistema(null)}
              className="ml-4 text-xs underline font-bold"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 py-6">
        {cargando ? (
          <div className="text-center py-20 text-slate-500 font-medium">
            Conectando con MySQL (orioncomputo_db) en XAMPP...
          </div>
        ) : (
          <>
            {/* ===================================================================== */}
            {/* VISTA 1: TIENDA VIRTUAL B2C + VERIFICADOR + CARRITO + CHECKOUT        */}
            {/* ===================================================================== */}
            {pestana === 'tienda' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* COLUMNA IZQUIERDA (2/3): CATÁLOGO CURADO */}
                <div className="lg:col-span-2 space-y-4">
                  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
                      <div>
                        <h2 className="text-lg font-bold text-slate-900">Catálogo Curado Bajo Pedido (Trujillo)</h2>
                        <p className="text-xs text-slate-600">
                          Solo se publican referencias con compatibilidad documentada y stock &ge; 3 u. en almacén Deltron Trujillo.
                        </p>
                      </div>
                      <label className="flex items-center gap-2 text-xs bg-slate-100 px-3 py-1.5 rounded-lg cursor-pointer">
                        <input
                          type="checkbox"
                          checked={mostrarInactivos}
                          onChange={(e) => setMostrarInactivos(e.target.checked)}
                        />
                        Mostrar las 6 ref. sin proveedor (*)
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {categorias.map((cat) => (
                        <button
                          key={cat}
                          onClick={() => setCategoriaSel(cat)}
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            categoriaSel === cat
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {productosFiltrados.map((prod) => {
                      const cumpleUmbral = prod.stockTrujillo >= 3;
                      return (
                        <div
                          key={prod.id}
                          className={`bg-white rounded-xl border p-4 shadow-sm flex flex-col justify-between ${
                            !prod.activoEnCatalogo ? 'opacity-65 border-dashed border-slate-300' : 'border-slate-200'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                              <span className="font-mono font-bold text-slate-700">{prod.codigoInterno}</span>
                              <span>Deltron: {prod.codigoDeltron || 'No disponible'}</span>
                            </div>

                            <h3 className="font-bold text-base text-slate-900 mb-1">{prod.nombre}</h3>

                            <div className="text-xs text-slate-600 space-y-0.5 mb-3">
                              <p>
                                <strong>Especificación:</strong> {prod.interfaz} · {prod.formato}
                              </p>
                              <p>
                                <strong>Garantía:</strong> {prod.garantiaMeses} meses (gestionada por OrionComputo)
                              </p>
                            </div>

                            {/* REGLA DE UMBRAL >= 3 UNIDADES EN TRUJILLO */}
                            {!prod.activoEnCatalogo ? (
                              <div className="bg-slate-100 text-slate-700 text-xs px-2.5 py-1.5 rounded-lg mb-3 font-medium">
                                Fuera de catálogo activo (Anexo A: sin stock en proveedor)
                              </div>
                            ) : cumpleUmbral ? (
                              <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs px-2.5 py-1.5 rounded-lg mb-3">
                                <strong>Disponible en Trujillo ({prod.stockTrujillo} u.)</strong> · Entrega hoy si pagas antes de 12:00
                              </div>
                            ) : (
                              <div className="bg-amber-50 border border-amber-200 text-amber-900 text-xs px-2.5 py-1.5 rounded-lg mb-3">
                                <strong>Stock bajo umbral ({prod.stockTrujillo} u. &lt; 3)</strong> · Sujeto a consulta / Siguiente día hábil
                              </div>
                            )}
                          </div>

                          <div>
                            <div className="flex items-baseline justify-between border-t border-slate-100 pt-3 mb-3">
                              <div>
                                <span className="text-xl font-extrabold text-slate-900">
                                  S/ {prod.precioFinal.toFixed(2)}
                                </span>
                                <span className="text-xs text-slate-500 ml-1">incl. IGV</span>
                              </div>
                              <span className="text-xs text-slate-500">Neto: S/ {prod.ventaNeta.toFixed(2)}</span>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <button
                                onClick={() => {
                                  setProdCompat(prod);
                                  setResCompat(null);
                                  setModeloEquipo('');
                                  registrarEvento('view_item', `Ficha vista: ${prod.codigoInterno}`, prod.ventaNeta);
                                }}
                                className="px-2.5 py-2.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-800 hover:bg-slate-100"
                              >
                                ¿Sirve para mi equipo?
                              </button>

                              <button
                                disabled={!prod.activoEnCatalogo}
                                onClick={() => agregarAlCarrito(prod)}
                                className={`px-2.5 py-2.5 rounded-lg text-xs font-bold text-white ${
                                  prod.activoEnCatalogo
                                    ? 'bg-slate-900 hover:bg-slate-800'
                                    : 'bg-slate-300 cursor-not-allowed'
                                }`}
                              >
                                {prod.activoEnCatalogo ? 'Añadir al carrito' : 'No disponible'}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* COLUMNA DERECHA (1/3): CARRITO + SERVICIOS + CHECKOUT */}
                <div className="space-y-4">
                  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
                      <h2 className="text-lg font-bold text-slate-900">Tu Carrito y Pago</h2>
                      {carrito.length > 0 && (
                        <span className="text-xs bg-amber-100 text-amber-900 font-bold px-2 py-1 rounded">
                          Precio bloqueado: {minutosRestantes}:{segsRestantes}
                        </span>
                      )}
                    </div>

                    {carrito.length === 0 ? (
                      <p className="text-xs text-slate-500 py-6 text-center">
                        Tu carrito está vacío. Prueba añadiendo un <strong>SSD512</strong> (&lt; S/ 400 netos, aplica cargo de reparto) o un <strong>SSD1TB</strong> (&ge; S/ 400 netos, envío incluido).
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {carrito.map((item) => (
                          <div
                            key={item.producto.codigoInterno}
                            className="flex items-center justify-between bg-slate-50 p-2.5 rounded-lg border border-slate-200"
                          >
                            <div className="pr-2">
                              <p className="text-xs font-bold text-slate-900">{item.producto.nombre}</p>
                              <p className="text-xs text-slate-500">
                                S/ {item.producto.precioFinal.toFixed(2)} c/u (incl. IGV)
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => cambiarCantidad(item.producto.codigoInterno, -1)}
                                className="w-7 h-7 rounded bg-white border border-slate-300 font-bold text-sm"
                              >
                                −
                              </button>
                              <span className="text-xs font-bold w-5 text-center">{item.cantidad}</span>
                              <button
                                onClick={() => cambiarCantidad(item.producto.codigoInterno, 1)}
                                className="w-7 h-7 rounded bg-white border border-slate-300 font-bold text-sm"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        ))}

                        {/* SERVICIOS DE VALOR AGREGADO (TABLA 10) */}
                        <div className="bg-emerald-50/70 border border-emerald-200 p-3 rounded-lg space-y-2">
                          <p className="text-xs font-bold text-emerald-950">
                            Servicios de acompañamiento (Mejoran contribución):
                          </p>
                          <label className="flex items-start gap-2 text-xs text-slate-800 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={requiereInstalacion}
                              onChange={(e) => setRequiereInstalacion(e.target.checked)}
                              className="mt-0.5"
                            />
                            <span>
                              <strong>Instalación a domicilio (+S/ 47.20 incl. IGV)</strong>: en el mismo viaje de entrega con prueba de funcionamiento.
                            </span>
                          </label>

                          {mouseInalambrico &&
                            !carrito.some((i) => i.producto.codigoInterno === 'MOUINA') && (
                              <button
                                type="button"
                                onClick={() => agregarAlCarrito(mouseInalambrico)}
                                className="w-full text-left text-xs bg-white border border-emerald-300 hover:bg-emerald-100 px-2.5 py-1.5 rounded font-semibold text-emerald-900"
                              >
                                + Añadir Mouse inalámbrico recomendado (S/ {mouseInalambrico.precioFinal.toFixed(2)})
                              </button>
                            )}
                        </div>

                        {/* DESGLOSE DE IMPORTES */}
                        <div className="text-xs space-y-1 border-t border-slate-200 pt-3">
                          <div className="flex justify-between">
                            <span className="text-slate-600">Subtotal productos (neto):</span>
                            <span>S/ {subtotalNeto.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-600">
                              Reparto local {subtotalNeto < 400 ? '(pedido < S/ 400 netos)' : '(incluido)'}:
                            </span>
                            <span className={envioNeto > 0 ? 'font-semibold text-amber-800' : 'text-emerald-700 font-semibold'}>
                              {envioNeto > 0 ? `S/ ${envioNeto.toFixed(2)} + IGV` : 'S/ 0.00 (Incluido)'}
                            </span>
                          </div>
                          {requiereInstalacion && (
                            <div className="flex justify-between">
                              <span className="text-slate-600">Instalación a domicilio (neto):</span>
                              <span>S/ 40.00 + IGV</span>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span className="text-slate-600">IGV (18 %):</span>
                            <span>S/ {igvTotal.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-base font-extrabold text-slate-900 border-t border-slate-200 pt-2">
                            <span>Total a pagar:</span>
                            <span>S/ {totalPagar.toFixed(2)}</span>
                          </div>
                        </div>

                        {/* COMPRA COMO INVITADO */}
                        <div className="space-y-2 border-t border-slate-200 pt-3">
                          <p className="text-xs font-bold text-slate-900">Compra como invitado (Trujillo)</p>
                          <input
                            type="text"
                            value={clienteNombre}
                            onChange={(e) => setClienteNombre(e.target.value)}
                            placeholder="Nombre completo"
                            className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-xs"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={clienteTelefono}
                              onChange={(e) => setClienteTelefono(e.target.value)}
                              placeholder="WhatsApp"
                              className="border border-slate-300 rounded px-2.5 py-1.5 text-xs"
                            />
                            <select
                              value={zonaEntrega}
                              onChange={(e) => setZonaEntrega(e.target.value)}
                              className="border border-slate-300 rounded px-2 py-1.5 text-xs"
                            >
                              <option>Trujillo Cercado</option>
                              <option>Víctor Larco</option>
                              <option>Huanchaco</option>
                              <option>La Esperanza</option>
                              <option>El Porvenir</option>
                              <option>Moche</option>
                            </select>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={tipoComprobante}
                              onChange={(e) => setTipoComprobante(e.target.value)}
                              className="border border-slate-300 rounded px-2 py-1.5 text-xs"
                            >
                              <option value="BOLETA">Boleta electrónica</option>
                              <option value="FACTURA">Factura (RUC)</option>
                            </select>
                            <input
                              type="text"
                              value={documentoCliente}
                              onChange={(e) => setDocumentoCliente(e.target.value)}
                              placeholder="DNI o RUC"
                              className="border border-slate-300 rounded px-2.5 py-1.5 text-xs"
                            />
                          </div>

                          <select
                            value={promesaEntrega}
                            onChange={(e) => setPromesaEntrega(e.target.value)}
                            className="w-full border border-slate-300 rounded px-2 py-1.5 text-xs"
                          >
                            <option>Hoy antes de las 18:00 (pago antes de 12:00)</option>
                            <option>Siguiente día hábil</option>
                          </select>

                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-600">Canal UTM simulado:</span>
                            <select
                              value={canalOrigen}
                              onChange={(e) => setCanalOrigen(e.target.value)}
                              className="border border-slate-300 rounded px-2 py-1 text-xs"
                            >
                              <option value="BUSQUEDA_PAGADA">Google Search (SEM)</option>
                              <option value="REDES_PAGADAS">Meta Ads (FB/IG)</option>
                              <option value="ORGANICO_DIRECTO">Orgánico / Directo</option>
                            </select>
                          </div>

                          <label className="flex items-start gap-2 text-xs text-slate-600 pt-1">
                            <input
                              type="checkbox"
                              checked={aceptoTerminos}
                              onChange={(e) => setAceptoTerminos(e.target.checked)}
                              className="mt-0.5"
                            />
                            <span>
                              Acepto condiciones de venta bajo pedido y política de datos personales (Ley 29733).
                            </span>
                          </label>

                          {/* BOTONES DE PASARELA EXTERNA SIMULADA (SECCIÓN 3.3.2) */}
                          <div className="pt-2 space-y-1.5">
                            <p className="text-[11px] font-bold text-slate-500 uppercase">
                              Pasarela Externa Simulada (Pruebas de pago):
                            </p>
                            <button
                              onClick={() => procesarCompra('APROBADO')}
                              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-lg text-xs"
                            >
                              1. Confirmar Pago Aprobado (Webhook OK)
                            </button>
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                onClick={() => procesarCompra('RECHAZADO')}
                                className="bg-rose-100 hover:bg-rose-200 text-rose-900 font-semibold py-2 rounded-lg text-xs"
                              >
                                2. Simular Rechazo
                              </button>
                              <button
                                onClick={() => procesarCompra('SIN_STOCK_PROVEEDOR')}
                                className="bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold py-2 rounded-lg text-xs"
                              >
                                3. Quiebre Deltron (Reembolso)
                              </button>
                            </div>
                          </div>

                          <div className="flex justify-between items-center pt-2 border-t border-slate-100 text-xs">
                            <button
                              type="button"
                              onClick={() => setMostrarLibroReclamaciones(true)}
                              className="text-slate-600 underline hover:text-slate-900"
                            >
                              Libro de Reclamaciones Virtual
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                registrarEvento('click_whatsapp', 'Clic asesoría desde checkout', subtotalNeto)
                              }
                              className="text-emerald-700 font-bold hover:underline"
                            >
                              Asesoría WhatsApp
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ===================================================================== */}
            {/* VISTA 2: SIMULADOR API DE DELTRON (CONTROL DE PROVEEDOR EN VIVO)      */}
            {/* ===================================================================== */}
            {pestana === 'deltron' && (
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Simulador B2B de API Deltron (Almacén Trujillo)
                  </h2>
                  <p className="text-xs text-slate-600">
                    Demuestra ante el jurado cómo la plataforma responde ante cambios de stock (&lt; 3 u.) o variaciones de costo mayorista (&gt; 2 % según Tabla 7).
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                        <th className="p-2.5">SKU</th>
                        <th className="p-2.5">Producto</th>
                        <th className="p-2.5">Costo Deltron</th>
                        <th className="p-2.5">Margen</th>
                        <th className="p-2.5">Precio Final (IGV)</th>
                        <th className="p-2.5">Stock Trujillo</th>
                        <th className="p-2.5">Simular evento en proveedor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {productos
                        .filter((p) => p.activoEnCatalogo)
                        .map((p) => (
                          <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50">
                            <td className="p-2.5 font-mono font-bold">{p.codigoInterno}</td>
                            <td className="p-2.5 font-medium">{p.nombre}</td>
                            <td className="p-2.5">S/ {p.costoNeto.toFixed(2)}</td>
                            <td className="p-2.5">{p.margen}%</td>
                            <td className="p-2.5 font-bold">S/ {p.precioFinal.toFixed(2)}</td>
                            <td className="p-2.5">
                              <span
                                className={`px-2 py-0.5 rounded font-bold ${
                                  p.stockTrujillo >= 3
                                    ? 'bg-emerald-100 text-emerald-900'
                                    : 'bg-amber-100 text-amber-900'
                                }`}
                              >
                                {p.stockTrujillo} u.
                              </span>
                            </td>
                            <td className="p-2.5 flex flex-wrap gap-1.5">
                              <button
                                onClick={() => simularProveedorDeltron(p.codigoInterno, 'BAJAR_STOCK_UMBRAL')}
                                className="bg-amber-100 hover:bg-amber-200 text-amber-900 px-2 py-1 rounded font-semibold"
                              >
                                Bajar stock a 2 u.
                              </button>
                              <button
                                onClick={() => simularProveedorDeltron(p.codigoInterno, 'SUBIR_COSTO_PROVEEDOR')}
                                className="bg-rose-100 hover:bg-rose-200 text-rose-900 px-2 py-1 rounded font-semibold"
                              >
                                Subir costo +3 %
                              </button>
                              <button
                                onClick={() => simularProveedorDeltron(p.codigoInterno, 'RESTAURAR_STOCK')}
                                className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-2 py-1 rounded font-semibold"
                              >
                                Restaurar 12 u.
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ===================================================================== */}
            {/* VISTA 3: PANEL INTERNO DE LOGÍSTICA (7 PASOS) E INTRANET              */}
            {/* ===================================================================== */}
            {pestana === 'intranet' && (
              <div className="space-y-6">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Portal Interno y Flujo Operativo Bajo Pedido (Tabla 9)
                    </h2>
                    <p className="text-xs text-slate-600">
                      Control de acceso basado en roles (RBAC) y trazabilidad desde el pago hasta el seguimiento posventa.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-slate-700">Rol activo:</span>
                    <select
                      value={rolActivo}
                      onChange={(e) => setRolActivo(e.target.value as 'COORDINACION' | 'LOGISTICA' | 'CATALOGO')}
                      className="border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold bg-slate-50"
                    >
                      <option value="LOGISTICA">Operaciones / Logística</option>
                      <option value="COORDINACION">Coordinación y Finanzas</option>
                      <option value="CATALOGO">Catálogo y Asesoría</option>
                    </select>
                  </div>
                </div>

                {/* COLA DE PEDIDOS */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                  <h3 className="font-bold text-base text-slate-900">
                    Cola de Pedidos en Operación ({pedidos.length})
                  </h3>

                  {pedidos.length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">
                      Aún no hay pedidos registrados. Realiza una compra de prueba en la pestaña <strong>1. Tienda Virtual</strong>.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {pedidos.map((ped) => (
                        <div
                          key={ped.id}
                          className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-mono font-extrabold text-sm text-slate-900 mr-2">
                                {ped.codigoPedido}
                              </span>
                              <span className="text-xs font-semibold text-slate-700">
                                {ped.clienteNombre} · {ped.zonaEntrega} ({ped.tipoComprobante})
                              </span>
                            </div>
                            <span
                              className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                                ped.estado === 'CANCELADO_REEMBOLSADO'
                                  ? 'bg-rose-100 text-rose-900'
                                  : ped.estado === 'ENTREGADO' || ped.estado === 'SEGUIMIENTO_CERRADO'
                                  ? 'bg-emerald-100 text-emerald-900'
                                  : 'bg-sky-100 text-sky-900'
                              }`}
                            >
                              Estado: {ped.estado}
                            </span>
                          </div>

                          <div className="text-xs text-slate-600 flex flex-wrap gap-4">
                            <span>
                              <strong>Total pagado:</strong> S/ {ped.totalPagado.toFixed(2)}
                            </span>
                            <span>
                              <strong>Promesa:</strong> {ped.promesaEntrega}
                            </span>
                            <span>
                              <strong>Instalación:</strong> {ped.requiereInstalacion ? 'Sí (+S/ 47.20)' : 'No'}
                            </span>
                            {ped.numeroSerieVerificado && (
                              <span className="text-emerald-800 font-bold">
                                Serie verificada: {ped.numeroSerieVerificado}
                              </span>
                            )}
                          </div>

                          {/* CONTROLES DE AVANCE LOGÍSTICO (ANEXO C.4) */}
                          {ped.estado !== 'CANCELADO_REEMBOLSADO' && (
                            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                              {ped.estado === 'PAGADO' && (
                                <button
                                  onClick={() => avanzarEstadoPedido(ped.codigoPedido, 'COMPRADO_DELTRON')}
                                  className="bg-slate-900 text-white text-xs px-3 py-1.5 rounded font-semibold"
                                >
                                  Paso 2: Comprar a Deltron (&le; 30 min)
                                </button>
                              )}
                              {ped.estado === 'COMPRADO_DELTRON' && (
                                <button
                                  onClick={() => avanzarEstadoPedido(ped.codigoPedido, 'RECOGIDO_TRUJILLO')}
                                  className="bg-slate-900 text-white text-xs px-3 py-1.5 rounded font-semibold"
                                >
                                  Paso 3: Registrar Recojo Almacén Trujillo (11:00 / 16:00)
                                </button>
                              )}
                              {ped.estado === 'RECOGIDO_TRUJILLO' && (
                                <div className="flex flex-wrap items-center gap-2">
                                  <input
                                    type="text"
                                    placeholder="N.° Serie (ej. SN-KTS9981)"
                                    value={seriesInput[ped.codigoPedido] || ''}
                                    onChange={(e) =>
                                      setSeriesInput((prev) => ({
                                        ...prev,
                                        [ped.codigoPedido]: e.target.value,
                                      }))
                                    }
                                    className="border border-slate-300 rounded px-2 py-1 text-xs bg-white"
                                  />
                                  <button
                                    onClick={() => avanzarEstadoPedido(ped.codigoPedido, 'CONTROL_CALIDAD')}
                                    className="bg-amber-500 text-slate-950 text-xs px-3 py-1.5 rounded font-bold"
                                  >
                                    Paso 4: Validar Sellos y Serie (&le; 10 min)
                                  </button>
                                </div>
                              )}
                              {ped.estado === 'CONTROL_CALIDAD' && (
                                <button
                                  onClick={() => avanzarEstadoPedido(ped.codigoPedido, 'EN_RUTA')}
                                  className="bg-sky-600 text-white text-xs px-3 py-1.5 rounded font-semibold"
                                >
                                  Paso 5: Embalar y Salir a Ruta Local
                                </button>
                              )}
                              {ped.estado === 'EN_RUTA' && (
                                <button
                                  onClick={() => avanzarEstadoPedido(ped.codigoPedido, 'ENTREGADO')}
                                  className="bg-emerald-600 text-white text-xs px-3 py-1.5 rounded font-semibold"
                                >
                                  Paso 6: Confirmar Entrega {ped.requiereInstalacion ? 'e Instalación' : ''}
                                </button>
                              )}
                              {ped.estado === 'ENTREGADO' && (
                                <button
                                  onClick={() => avanzarEstadoPedido(ped.codigoPedido, 'SEGUIMIENTO_CERRADO')}
                                  className="bg-purple-600 text-white text-xs px-3 py-1.5 rounded font-semibold"
                                >
                                  Paso 7: Registrar Encuesta Posventa (3 y 30 días)
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* REPOSITORIO INTERNO DE PROCEDIMIENTOS (SECCIÓN 3.8) */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-base text-slate-900 mb-2">
                    Repositorio Interno de Procedimientos Vigentes (Sección 3.8)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <p className="font-bold text-slate-900 mb-1">1. Ventanas de Recojo Deltron</p>
                      <p className="text-slate-600">
                        Pedidos pagados antes de las 12:00 se recogen en ventana de 11:00 o 16:00 en almacén Trujillo para entrega el mismo día.
                      </p>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <p className="font-bold text-slate-900 mb-1">2. Criterio de Compatibilidad</p>
                      <p className="text-slate-600">
                        Nunca prometer compatibilidad sin modelo exacto o captura CPU-Z. En DDR4 verificar DIMM (PC) vs SODIMM (Laptop).
                      </p>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <p className="font-bold text-slate-900 mb-1">3. Garantías RMA y Reclamaciones</p>
                      <p className="text-slate-600">
                        OrionComputo tramita el RMA directo ante Deltron. Libro de Reclamaciones se responde en máximo 15 días hábiles (Indecopi).
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ===================================================================== */}
            {/* VISTA 4: MONITOR DE ANALÍTICA GA4 Y CUADRO DE MANDO (CAPÍTULO IV)     */}
            {/* ===================================================================== */}
            {pestana === 'analitica' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* CONSOLA DE EVENTOS GA4 EN TIEMPO REAL */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Consola GA4 DebugView (Tabla 15 en Vivo)
                    </h2>
                    <p className="text-xs text-slate-600">
                      Cada interacción en la tienda dispara eventos estructurados en moneda PEN y zona horaria America/Lima.
                    </p>
                  </div>

                  <div className="space-y-2 max-h-[460px] overflow-y-auto">
                    {eventos.length === 0 ? (
                      <p className="text-xs text-slate-500 py-8 text-center">
                        Navega en la tienda (mira una ficha, consulta compatibilidad o realiza un pedido) para ver los eventos aquí.
                      </p>
                    ) : (
                      eventos.map((ev) => (
                        <div
                          key={ev.id}
                          className="p-2.5 rounded-lg bg-slate-900 text-slate-100 text-xs flex items-start justify-between gap-2"
                        >
                          <div>
                            <span className="font-mono font-bold text-emerald-400">{ev.nombre}</span>
                            <p className="text-slate-300 mt-0.5">{ev.detalle}</p>
                          </div>
                          {ev.valorPen !== null && (
                            <span className="font-mono bg-slate-800 px-2 py-0.5 rounded text-amber-300 whitespace-nowrap">
                              S/ {ev.valorPen.toFixed(2)}
                            </span>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* CUADRO DE MANDO ECONÓMICO DEL INFORME */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Cuadro de Mando: Simulación vs. Demo en Vivo
                    </h2>
                    <p className="text-xs text-slate-600">
                      Resumen ejecutivo del Capítulo IV (75 pedidos simulados vs. pedidos creados hoy en tu PC).
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <p className="text-xs text-slate-500">Pedidos válidos en demo</p>
                      <p className="text-2xl font-extrabold text-slate-900">{pedidosPagados.length}</p>
                      <p className="text-[11px] text-slate-600">Ventas netas: S/ {ventasNetasReales.toFixed(2)}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                      <p className="text-xs text-emerald-800">Adopción de instalación</p>
                      <p className="text-2xl font-extrabold text-emerald-950">
                        {pedidosPagados.length > 0
                          ? `${Math.round((pedidosConInstalacion / pedidosPagados.length) * 100)}%`
                          : '0%'}
                      </p>
                      <p className="text-[11px] text-emerald-800">Meta del modelo: 25 %</p>
                    </div>
                  </div>

                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                        <th className="p-2 text-left">Indicador del Informe</th>
                        <th className="p-2 text-right">Escenario Base</th>
                        <th className="p-2 text-right">Con Servicios</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="p-2 font-medium">Contribución promedio por pedido</td>
                        <td className="p-2 text-right">S/ 50.08</td>
                        <td className="p-2 text-right font-bold text-emerald-700">S/ 60.65</td>
                      </tr>
                      <tr>
                        <td className="p-2 font-medium">Resultado operativo (75 pedidos)</td>
                        <td className="p-2 text-right text-rose-700">−S/ 1,193.74</td>
                        <td className="p-2 text-right text-amber-700">−S/ 401.38</td>
                      </tr>
                      <tr>
                        <td className="p-2 font-medium">Punto de equilibrio (pedidos/mes)</td>
                        <td className="p-2 text-right">99 pedidos</td>
                        <td className="p-2 text-right font-bold text-emerald-700">82 pedidos</td>
                      </tr>
                      <tr>
                        <td className="p-2 font-medium">Caja inicial requerida (Tabla 6)</td>
                        <td className="p-2 text-right">S/ 14,550.00</td>
                        <td className="p-2 text-right">S/ 14,550.00</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* MODAL VERIFICADOR DE COMPATIBILIDAD */}
      {prodCompat && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-40">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-xl space-y-3">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-bold text-base text-slate-900">Verificador de Compatibilidad</h3>
                <p className="text-xs text-slate-500">{prodCompat.nombre}</p>
              </div>
              <button onClick={() => setProdCompat(null)} className="text-slate-500 font-bold text-sm">
                ✕
              </button>
            </div>

            <form onSubmit={verificarCompatibilidad} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ingresa el modelo exacto de tu laptop o placa madre:
                </label>
                <input
                  type="text"
                  value={modeloEquipo}
                  onChange={(e) => setModeloEquipo(e.target.value)}
                  placeholder="Ej. Lenovo IdeaPad 3"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  required
                />
              </div>

              <div className="flex flex-wrap gap-1">
                {['Lenovo IdeaPad 3', 'Placa Madre B450M / B550M', 'Laptop antigua DDR3 (2014)', 'Modelo sin registro'].map(
                  (ej) => (
                    <button
                      key={ej}
                      type="button"
                      onClick={() => setModeloEquipo(ej)}
                      className="text-[11px] bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded text-slate-700"
                    >
                      {ej}
                    </button>
                  )
                )}
              </div>

              <button
                type="submit"
                className="w-full bg-slate-900 text-white py-2 rounded-lg text-xs font-bold"
              >
                Comprobar regla documentada
              </button>
            </form>

            {resCompat && (
              <div
                className={`p-3 rounded-lg text-xs border ${
                  resCompat.resultado === 'compatible'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : resCompat.resultado === 'incompatible'
                    ? 'bg-rose-50 border-rose-300 text-rose-950'
                    : 'bg-amber-50 border-amber-300 text-amber-950'
                }`}
              >
                <p className="font-bold uppercase mb-1">Resultado: {resCompat.resultado.replace('_', ' ')}</p>
                <p>{resCompat.mensaje}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL LIBRO DE RECLAMACIONES VIRTUAL */}
      {mostrarLibroReclamaciones && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-40">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-xl space-y-3 text-xs">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-bold text-sm text-slate-900">Libro de Reclamaciones Virtual (Indecopi)</h3>
              <button onClick={() => setMostrarLibroReclamaciones(false)} className="font-bold">
                ✕
              </button>
            </div>
            <p className="text-slate-600">
              Conforme al Código de Protección y Defensa del Consumidor (Ley 29571), OrionComputo emite constancia inmediata y responde reclamos o quejas en un plazo máximo improrrogable de <strong>15 días hábiles</strong>.
            </p>
            <button
              onClick={() => {
                setMostrarLibroReclamaciones(false);
                setMensajeSistema({
                  tipo: 'ok',
                  texto: 'Vista previa de Libro de Reclamaciones verificada correctamente.',
                });
              }}
              className="w-full bg-slate-900 text-white py-2 rounded-lg font-bold"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  );
}