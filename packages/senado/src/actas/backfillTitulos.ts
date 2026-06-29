import { shouldWriteFromDatabase } from '@argentinadatos/core/src/utils/database-mode.ts'
import { generateEndpointEstatico, generateEndpointEstaticoAll } from './actasEndpoints.ts'
import { ActasDatabaseService } from './database/service.ts'
import { scrapeTitulo } from './scrapeTitulo.ts'

export interface BackfillResult {
  checked: number
  updated: number
  ids: number[]
}

// Reusa la conexión del crawler si se la pasan; si no, abre y cierra la suya.
export async function backfillTitulos(existingDb?: ActasDatabaseService): Promise<BackfillResult> {
  let db: ActasDatabaseService
  const ownsDb = existingDb == null

  if (existingDb) {
    db = existingDb
  }
  else {
    const TURSO_DATABASE_URL = process.env.VITE_TURSO_DATABASE_URL
    const TURSO_AUTH_TOKEN = process.env.VITE_TURSO_AUTH_TOKEN

    if (!TURSO_DATABASE_URL || !TURSO_AUTH_TOKEN || !shouldWriteFromDatabase()) {
      return { checked: 0, updated: 0, ids: [] }
    }

    db = new ActasDatabaseService(TURSO_DATABASE_URL, TURSO_AUTH_TOKEN)
    await db.initialize()
  }

  try {
    const emptyActas = await db.getActasSinTitulo()
    const timestamp = new Date().toISOString()

    const itemsToInsert: { actaId: number, año: number, data: any, timestamp: string }[] = []
    for (const { actaId, año, data } of emptyActas) {
      const titulo = await scrapeTitulo(actaId)
      if (titulo) {
        itemsToInsert.push({ actaId, año, data: { ...data, titulo }, timestamp })
      }
    }

    if (itemsToInsert.length > 0) {
      await db.insertBatchActas(itemsToInsert)

      for (const año of new Set(itemsToInsert.map(item => item.año))) {
        await generateEndpointEstatico(db, año)
      }
      await generateEndpointEstaticoAll(db)
    }

    const ids = itemsToInsert.map(item => item.actaId)
    const detail = ids.length ? ` (${ids.join(', ')})` : ''
    console.log(`🔁 Backfill de títulos: ${ids.length}/${emptyActas.length} actas actualizadas${detail}`)

    return { checked: emptyActas.length, updated: ids.length, ids }
  }
  finally {
    if (ownsDb) {
      db.close()
    }
  }
}
