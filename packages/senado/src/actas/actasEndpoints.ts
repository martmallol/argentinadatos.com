import type { ActasDatabaseService } from './database/service.ts'
import { writeEndpoint } from '@argentinadatos/core/src/utils/writeEndpoint.ts'

export async function generateEndpointEstatico(db: ActasDatabaseService, año: number) {
  const todosLosDatos = await db.getActasByAño(año)

  writeEndpoint(`/senado/actas/${año}`, todosLosDatos)
}

export async function generateEndpointEstaticoAll(db: ActasDatabaseService) {
  const todosLosDatos = await db.getAllActas()

  writeEndpoint('/senado/actas', todosLosDatos)
}
