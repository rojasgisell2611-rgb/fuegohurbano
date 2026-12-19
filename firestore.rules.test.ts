/**
 * Pruebas conceptuales / suite TDD para firestore.rules con @firebase/rules-unit-testing.
 * Nota: Para ejecutarlas localmente, instala @firebase/rules-unit-testing y ejecuta el emulador de Firestore.
 */
export const dirtyDozenCases = [
  { id: 1, name: 'Crear producto sin autenticación', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Actualizar precio con email admin no verificado', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Listar /orders como visitante', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Listar /messages como visitante', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Crear pedido con status entregado', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Crear pedido con campo sombra isAdmin: true', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Crear pedido con total <= 0', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Crear pedido con más de 30 items', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Crear pedido con orderId mayor a 128 chars', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Actualizar pedido con status numérico', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Auto-asignar admin en /admins/{uid}', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Crear mensaje con createdAt distinto a request.time', expected: 'PERMISSION_DENIED' },
];
