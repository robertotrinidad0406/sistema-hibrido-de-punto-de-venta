# Modelo de datos del POS híbrido

El esquema contiene 16 tablas para catálogo, inventario, ventas presenciales, clientes, pedidos, usuarios y caja. Los precios y costos unitarios se copian a las líneas de venta y pedido para conservar el valor histórico; no se modela el costo de envío porque lo gestiona un servicio externo.

## Diagrama entidad-relación

```mermaid
erDiagram
  Role ||--o{ User : asigna
  User ||--o| Customer : cuenta_web
  Category ||--o{ Product : agrupa
  Customer ||--o{ Address : registra
  Customer ||--o{ Cart : crea
  Cart ||--|{ CartItem : contiene
  Product ||--o{ CartItem : agrega
  Customer ||--o{ Order : realiza
  Address ||--o{ Order : destino
  User o|--o{ Order : registra
  Order ||--|{ OrderItem : incluye
  Product ||--o{ OrderItem : solicitado
  Order ||--o{ OrderStatusHistory : historial
  User o|--o{ OrderStatusHistory : cambia
  User ||--o{ CashRegister : abre
  User o|--o{ CashRegister : cierra
  CashRegister ||--o{ Sale : agrupa
  User ||--o{ Sale : cobra
  Customer o|--o{ Sale : compra
  Sale ||--|{ SaleItem : incluye
  Product ||--o{ SaleItem : vendido
  CashRegister ||--o{ CashMovement : registra
  User ||--o{ CashMovement : realiza
  Sale o|--o{ CashMovement : genera
  Product ||--o{ InventoryMovement : registra
  User o|--o{ InventoryMovement : modifica
  Sale o|--o{ InventoryMovement : origina
  Order o|--o{ InventoryMovement : origina
```

## Por qué existe cada tabla

| Tabla | Propósito |
|---|---|
| `roles` | Define los perfiles y permisos asignables a usuarios. |
| `users` | Guarda las cuentas internas y web, credenciales cifradas y estado. |
| `categories` | Permite organizar y filtrar el catálogo. |
| `products` | Conserva catálogo, costo, precio y stock vigente. |
| `customers` | Separa los datos de clientes y permite ventas sin cuenta web. |
| `addresses` | Guarda destinos reutilizables con una dirección predeterminada. |
| `carts` | Mantiene el carrito web y su estado de compra. |
| `cart_items` | Relaciona productos y cantidades dentro de un carrito. |
| `cash_registers` | Controla quién abrió y cerró cada caja y sus montos. |
| `orders` | Registra pedidos de ecommerce o redes y el destino del comprador. |
| `order_items` | Conserva cantidades, precio y costo históricos de cada pedido. |
| `order_status_history` | Audita cada transición del ciclo de vida de un pedido. |
| `sales` | Consolida comprobante, usuario, caja, pago y total de mostrador. |
| `sale_items` | Conserva cantidades, precio y costo históricos de cada venta. |
| `cash_movements` | Audita ventas, depósitos, retiros y ajustes de caja. |
| `inventory_movements` | Explica cada cambio de stock y su operación de origen. |

## Decisiones de normalización

- `customers.user_id` es opcional: un cliente puede comprar en mostrador sin cuenta web. Si se registra, el usuario puede asociarse a un único cliente.
- Los pedidos guardan tanto `address_id` como una instantánea de entrega, para que un cambio posterior de dirección no altere envíos históricos. La llave compuesta garantiza que la dirección pertenezca al mismo cliente.
- Los precios y costos unitarios viven en las líneas de venta y pedido; así se conserva el margen histórico aunque cambie el precio actual del producto.
- `products.stock` representa la existencia actual y `inventory_movements` conserva su auditoría.
- No existe importe ni cálculo de envío: la mensajería se contrata fuera del sistema.
- El SQL de referencia relacionaba `users.id` con `customers.user_id`, lo que obligaría a que todo empleado también fuera cliente. El modelo invierte esa llave y la hace opcional en `customers`, para permitir los tres roles requeridos.
