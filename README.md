# OrionComputo — MVP E-Commerce B2C Bajo Pedido (Trujillo)

Prototipo funcional de tienda virtual de componentes de cómputo, almacenamiento y periféricos que opera bajo el modelo **venta bajo pedido sin inventario propio**, sincronizado con el catálogo del distribuidor mayorista **Deltron** en Trujillo.

---

## Arquitectura y Tecnologías

* **Frontend y Backend:** Next.js (App Router), React, TypeScript y Tailwind CSS.
* **ORM y Base de Datos:** Prisma ORM v6 conectado a **MySQL local (XAMPP)**.
* **Analítica y Simuladores:** Consola local de eventos **Google Analytics 4 (GA4)**, simulador B2B de API Deltron y pasarela de pagos externa simulada.

---

## Módulos del Sistema

1. **Tienda Virtual B2C (`Mobile-First`):**
   * Catálogo curado de **14 referencias activas** con costos reales de distribuidor Deltron (Anexo A) y filtro para visualizar las 6 referencias excluidas sin proveedor (`*`).
   * **Regla de umbral de seguridad:** Muestra entrega el mismo día (pagos antes de las 12:00) solo cuando el stock en Trujillo es $\ge 3$ unidades.
   * **Verificador `¿Sirve para mi equipo?`:** Valida reglas documentadas de compatibilidad (SSD NVMe / RAM DDR4) y registra el evento en analítica.
   * **Carrito y Checkout Inteligente:** Bloqueo de precio por 30 minutos, cálculo automático de cargo de reparto (S/ 8.00 netos en pedidos $< \text{S/ } 400.00$ netos), instalación a domicilio opcional ($+\text{S/ } 40.00$ netos), compra como invitado, Libro de Reclamaciones virtual y pasarela simulada (aprobado, rechazo o quiebre de stock con reembolso).
2. **Simulador API de Deltron:**
   * Permite simular en vivo la caída de stock por debajo de 3 unidades o el alza de costos del proveedor ($+3\text{ \%}$) para demostrar el recálculo automático de precios y márgenes en el servidor.
3. **Panel Logística e Intranet (RBAC):**
   * Selector de roles operativos (*Operaciones/Logística*, *Coordinación y Finanzas*, *Catálogo y Asesoría*).
   * Gestión del flujo de **7 pasos** desde el pago confirmado hasta el seguimiento posventa, incluyendo el registro obligatorio del **número de serie** en Control de Calidad.
   * Repositorio interno de procedimientos vigentes (ventanas de recojo 11:00 / 16:00, criterios de compatibilidad y garantías RMA).
4. **Analítica GA4 y Cuadro de Mando:**
   * Registro en tiempo real de eventos recomendados (`view_item`, `consultar_compatibilidad`, `add_to_cart`, `begin_checkout`, `purchase`, `solicitar_instalacion`, `refund`) en moneda `PEN` y comparación de KPIs frente al modelo económico del proyecto.

---

## Requisitos Previos

* **Node.js** (versión LTS instalada).
* **XAMPP** (con el módulo **MySQL** activo).
* **Visual Studio Code** y **Git**.

---

## Guía de Instalación Local (Paso a Paso)

### 1. Crear la base de datos en XAMPP
1. Abre el **Panel de Control de XAMPP** e inicia **Apache** y **MySQL**.
2. Entra a `http://localhost/phpmyadmin`, haz clic en **Nueva** y crea una base de datos llamada:
   ```text
   orioncomputo_db
   ```

### 2. Clonar el repositorio
Abre **Git Bash** en la carpeta donde guardas tus proyectos y ejecuta:
```bash
git clone [https://github.com/Jhonel97net/orioncomputo-web.git](https://github.com/Jhonel97net/orioncomputo-web.git)
cd orioncomputo-web
code .
```

### 3. Configurar la variable de entorno (`.env`)
En la raíz del proyecto (junto a `package.json`), crea un archivo llamado **`.env`** y pega esta línea:
```env
DATABASE_URL="mysql://root:@localhost:3306/orioncomputo_db"
```
*(Si tu usuario `root` de XAMPP tiene contraseña, escríbela después de los dos puntos: `mysql://root:tu_clave@localhost:3306/orioncomputo_db`).*

### 4. Instalar dependencias, crear tablas y cargar el catálogo
Abre la terminal integrada de VS Code (`Ctrl + ñ`) y ejecuta estos comandos en orden:
```bash
npm install
npx prisma db push
npx tsx prisma/seed.ts
```
*(Verificación: La consola mostrará `Seed completado: 20 productos de Deltron y 4 reglas de compatibilidad cargados`).*

### 5. Levantar el sistema
```bash
npm run dev
```
Abre tu navegador en **`http://localhost:3000`**.

---

## Equipo del Proyecto (UPN — E-Business y Analítica Web)

* Arteaga Sánchez, Heyner Jhonel
* Asmad Vergara, Félix Alejandro
* Bejarano de la Cruz, Renzo Giovanny
* Cayetano Azañero, César Orlando
* García Segura, Luis Diego
* Reyes Díaz, Frank Michael
* Román Murga, Angie Joselin
