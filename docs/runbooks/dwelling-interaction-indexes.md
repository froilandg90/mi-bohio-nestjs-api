# Índices para vistas y likes de anuncios

Las colecciones `dwellinglikes` y `dwellingviews` usan `ObjectId` en `dwellingId`
y `userId`, y requieren unicidad por pareja. Los schemas de Nest declaran los
índices, pero `autoIndex` está desactivado; desplegarlos como paso controlado
antes de activar las rutas.

1. Seleccionar la base de datos de la API.
2. Confirmar que no existan pares duplicados y revisar cualquier resultado antes
   de cambiar datos:

   ```javascript
   db.dwellinglikes.aggregate([
     { $group: { _id: { dwellingId: "$dwellingId", userId: "$userId" }, count: { $sum: 1 } } },
     { $match: { count: { $gt: 1 } } }
   ])

   db.dwellingviews.aggregate([
     { $group: { _id: { dwellingId: "$dwellingId", userId: "$userId" }, count: { $sum: 1 } } },
     { $match: { count: { $gt: 1 } } }
   ])
   ```

3. Confirmar también que ambos campos tengan tipo `ObjectId` en los documentos
   existentes. No eliminar ni convertir registros automáticamente: definir la
   limpieza como una migración de datos revisada si los chequeos encuentran
   inconsistencias.
4. Crear los índices:

   ```javascript
   db.dwellinglikes.createIndex(
     { dwellingId: 1, userId: 1 },
     { unique: true, name: "uniq_dwellinglikes_dwellingId_userId" }
   )

   db.dwellingviews.createIndex(
     { dwellingId: 1, userId: 1 },
     { unique: true, name: "uniq_dwellingviews_dwellingId_userId" }
   )
   ```

5. Confirmar los nombres/propiedades con `getIndexes()` y verificar el servicio
   con el e2e de Dwellings. No habilitar `autoIndex` globalmente para crear estos
   índices.
