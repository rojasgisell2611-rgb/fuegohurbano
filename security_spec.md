# Especificación de Seguridad (TDD) — Firestore

## 1. Invariantes de datos
1. Todo el catálogo público (`categories`, `products`, `promotions`, `settings/business`) es de solo lectura para visitantes y modificable exclusivamente por administradores autenticados y verificados (`email_verified == true`).
2. Los pedidos (`orders`) y mensajes (`messages`) contienen PII (teléfono, dirección, correo). Ningún visitante ni usuario no-admin puede leer, listar, actualizar ni eliminar documentos.
3. En `orders`, todo pedido nuevo debe crearse con `status == 'pendiente'`, `total > 0`, `subtotal > 0`, `discount >= 0`, `deliveryFee >= 0`, lista `items` con máximo 30 elementos y timestamps del servidor (`request.time`).
4. En `messages`, todo mensaje nuevo debe crearse con `status == 'nuevo'` y `createdAt == request.time`.
5. No se permite ningún campo sombra (`hasOnly`). Todas las cadenas y arreglos tienen límites de tamaño explícitos.
6. Nadie puede auto-asignarse rol de administrador en `/admins/{uid}` desde el cliente.

## 2. Payloads maliciosos ("Dirty Dozen")
1. Crear producto siendo visitante no autenticado -> DENY.
2. Actualizar precio de producto con email igual al admin pero `email_verified: false` -> DENY.
3. Leer/listar `/orders` siendo visitante o usuario estándar -> DENY (PII isolation).
4. Leer/listar `/messages` siendo visitante -> DENY (PII isolation).
5. Crear pedido con `status: 'entregado'` (salto de estado) -> DENY.
6. Crear pedido con campo sombra `isAdmin: true` -> DENY.
7. Crear pedido con `total: -50` -> DENY.
8. Crear pedido con `items` de 50 elementos (> 30) -> DENY.
9. Crear pedido con ID de documento de 200 caracteres -> DENY.
10. Actualizar estado de pedido con tipo inválido (`status: 123`) -> DENY.
11. Crear documento en `/admins/{uid}` desde el cliente -> DENY.
12. Crear mensaje con `createdAt` falsificado distinto de `request.time` -> DENY.
