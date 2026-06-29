import { describe, expect, it, vi } from 'vitest'
import { backfillTitulos } from '../src/actas/backfillTitulos.ts'
import { ActasDatabaseService } from '../src/actas/database/service.ts'
import { scrapeTitulo } from '../src/actas/scrapeTitulo.ts'

vi.mock('../src/actas/scrapeTitulo.ts', () => ({
  scrapeTitulo: vi.fn(),
}))

vi.mock('../src/actas/actasEndpoints.ts', () => ({
  generateEndpointEstatico: async () => {},
  generateEndpointEstaticoAll: async () => {},
}))

const scrapeTituloMock = vi.mocked(scrapeTitulo)

describe('backfillTitulos', () => {
  it('fills empty titulos reusing the connection', async () => {
    scrapeTituloMock.mockImplementation(async (actaId: number) => `Título recuperado ${actaId}`)

    const db = new ActasDatabaseService(':memory:', '')
    await db.initialize()

    const timestamp = new Date().toISOString()
    await db.insertBatchActas([
      { actaId: 1, año: 2025, data: { actaId: 1, titulo: 'Ya tiene', fecha: '2025-01-01' }, timestamp },
      { actaId: 2, año: 2025, data: { actaId: 2, titulo: '', fecha: '2025-02-01' }, timestamp },
      { actaId: 3, año: 2024, data: { actaId: 3, titulo: '', fecha: '2024-12-30' }, timestamp },
    ])

    const result = await backfillTitulos(db)

    expect(result.checked).toBe(2)
    expect(result.updated).toBe(2)
    expect(result.ids).toEqual([2, 3])

    const actas = await db.getAllActas()
    expect(actas.find((a: any) => a.actaId === 1).titulo).toBe('Ya tiene')
    expect(actas.find((a: any) => a.actaId === 2).titulo).toBe('Título recuperado 2')
    expect(actas.find((a: any) => a.actaId === 3).titulo).toBe('Título recuperado 3')

    db.close()
  })

  it('leaves the acta empty when the title cannot be scraped', async () => {
    scrapeTituloMock.mockResolvedValue('')

    const db = new ActasDatabaseService(':memory:', '')
    await db.initialize()

    const timestamp = new Date().toISOString()
    await db.insertBatchActas([
      { actaId: 5, año: 2025, data: { actaId: 5, titulo: '', fecha: '2025-03-01' }, timestamp },
    ])

    const result = await backfillTitulos(db)

    expect(result.checked).toBe(1)
    expect(result.updated).toBe(0)
    expect(result.ids).toEqual([])

    const actas = await db.getAllActas()
    expect(actas.find((a: any) => a.actaId === 5).titulo).toBe('')

    db.close()
  })

  it('does nothing when there are no empty titulos', async () => {
    const db = new ActasDatabaseService(':memory:', '')
    await db.initialize()

    await db.insertBatchActas([
      { actaId: 1, año: 2025, data: { actaId: 1, titulo: 'Tiene', fecha: '2025-01-01' }, timestamp: new Date().toISOString() },
    ])

    const result = await backfillTitulos(db)

    expect(result.checked).toBe(0)
    expect(result.updated).toBe(0)

    db.close()
  })
})
