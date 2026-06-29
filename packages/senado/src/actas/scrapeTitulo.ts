import * as cheerio from 'cheerio'

export async function scrapeTitulo(actaId: number): Promise<string> {
  try {
    const url = `https://www.senado.gob.ar/votaciones/detalleActa/${actaId}`
    const response = await fetch(url)
    const html = await response.text()

    const $ = cheerio.load(html)

    const titulo = ($('div.row div.col-lg-6.col-sm-6:first-child p:nth-child(2)').text().trim()).replace(/[\n\t\r]/g, '').replace(/\s+/g, ' ')

    return titulo
  }
  catch (error) {
    console.error(`❌ Error al obtener título del Acta ${actaId}:`, error)
    return ''
  }
}
