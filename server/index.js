import http from 'node:http'
import { GoogleGenAI } from '@google/genai'

const port = Number(process.env.PORT || 3001)
const maxImageBytes = 5 * 1024 * 1024
const maxRequestBytes = 7 * 1024 * 1024
const models = ['gemini-3-flash-preview', 'gemini-4-hydrogen']

const schema = {
  type: 'object',
  properties: {
    plant: { type: 'string' },
    condition: { type: 'string' },
    status: { type: 'string', enum: ['kemungkinan', 'belum_dapat_dipastikan'] },
    observations: { type: 'array', items: { type: 'string' } },
    reason: { type: 'string' },
    cause: { type: 'string' },
    characteristics: { type: 'string' },
    initial_actions: { type: 'array', items: { type: 'string' } },
    prevention: { type: 'array', items: { type: 'string' } },
  },
  required: ['plant', 'condition', 'status', 'observations', 'reason', 'cause', 'characteristics', 'initial_actions', 'prevention'],
  additionalProperties: false,
}

function reply(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(body))
}

async function readBody(req) {
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    total += chunk.length
    if (total > maxRequestBytes) {
      const error = new Error('Ukuran foto maksimal 5 MB.')
      error.status = 413
      throw error
    }
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

function validateImage(mimeType, base64) {
  if (!['image/jpeg', 'image/png'].includes(mimeType) || typeof base64 !== 'string') return null
  const bytes = Buffer.from(base64, 'base64')
  if (!bytes.length || bytes.length > maxImageBytes) return null
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  const png = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  if ((mimeType === 'image/jpeg' && !jpeg) || (mimeType === 'image/png' && !png)) return null
  return bytes.toString('base64')
}

const server = http.createServer(async (req, res) => {
  if (req.url !== '/api/detect' || req.method !== 'POST') {
    reply(res, 404, { error: 'Endpoint tidak ditemukan.' })
    return
  }
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'isi_key_di_komputer_sendiri') {
    reply(res, 503, { error: 'GEMINI_API_KEY belum diatur di server.' })
    return
  }

  try {
    const body = await readBody(req)
    const image = validateImage(body.mimeType, body.imageBase64)
    if (!image) {
      reply(res, 400, { error: 'Foto harus JPG/PNG yang valid dan maksimal 5 MB.' })
      return
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { apiVersion: 'v1beta' },
    })
    const input = [
      { type: 'text', text: 'Analisis foto daun tanaman ini dalam bahasa Indonesia. observations hanya berisi gejala yang benar-benar tampak pada foto. Identifikasi tanaman dan kemungkinan kondisi jika bukti cukup; status selalu kemungkinan, bukan diagnosis pasti. Jika tidak jelas gunakan belum_dapat_dipastikan dan condition Belum dapat dipastikan. reason menjelaskan dasar visualnya. cause dan characteristics adalah informasi umum tentang kondisi yang diduga, jangan mengklaim penyebab spesifik terbukti dari foto. initial_actions dan prevention masing-masing 2-3 saran praktis yang konservatif tanpa nama atau dosis pestisida. Jika status belum_dapat_dipastikan, isi cause dan characteristics dengan Belum dapat dipastikan dan beri saran pemeriksaan ulang yang aman. Jangan mengarang persentase keyakinan. Jawab singkat sesuai skema JSON.' },
      { type: 'image', data: image, mime_type: body.mimeType },
    ]
    let response
    let model
    for (const candidate of models) {
      try {
        response = await ai.interactions.create({
          model: candidate,
          input,
          response_format: { type: 'text', mime_type: 'application/json', schema },
        })
        model = candidate
        break
      } catch (error) {
        if (error.status !== 503 || candidate === models.at(-1)) throw error
        console.warn(`${candidate} sedang penuh; mencoba ${models[1]}.`)
      }
    }
    let result
    try {
      result = JSON.parse(response.output_text)
    } catch {
      throw new Error('Respons model bukan JSON yang valid')
    }
    if (!result ||
      !['kemungkinan', 'belum_dapat_dipastikan'].includes(result.status) ||
      typeof result.plant !== 'string' ||
      typeof result.condition !== 'string' ||
      typeof result.reason !== 'string' ||
      typeof result.cause !== 'string' ||
      typeof result.characteristics !== 'string' ||
      !Array.isArray(result.observations) ||
      !result.observations.every((item) => typeof item === 'string') ||
      !Array.isArray(result.initial_actions) ||
      !result.initial_actions.every((item) => typeof item === 'string') ||
      !Array.isArray(result.prevention) ||
      !result.prevention.every((item) => typeof item === 'string')) {
      throw new Error('Respons model tidak sesuai format')
    }
    reply(res, 200, { ...result, model })
  } catch (error) {
    if (error.status === 413) reply(res, 413, { error: error.message })
    else if (error.status === 429) reply(res, 429, { error: 'Kuota Gemini untuk model ini sudah tercapai. Tunggu hingga kuota direset atau periksa Rate Limit di Google AI Studio.' })
    else if (error instanceof SyntaxError) reply(res, 400, { error: 'Permintaan tidak valid.' })
    else {
      console.error('Gemini request failed:', error.message)
      reply(res, 502, { error: 'Analisis gagal. Periksa key, kuota, dan koneksi server lalu coba lagi.' })
    }
  }
})

server.listen(port, '127.0.0.1', () => console.log(`PlantCare API berjalan di http://localhost:${port}`))
