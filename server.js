
import express from 'express'
import multer from 'multer'
import cors from 'cors'
import dotenv from 'dotenv'

dotenv.config()

const app = express()
const PORT = 3001

app.use(cors())
app.use(express.json())

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024
  }
})

app.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: 'File belum dipilih.'
      })
    }

    const jwt = process.env.PINATA_JWT

    if (!jwt) {
      return res.status(500).json({
        error: 'PINATA_JWT belum diatur.'
      })
    }

    const formData = new FormData()

    const fileBlob = new Blob(
      [req.file.buffer],
      { type: req.file.mimetype }
    )

    // Upload file terlebih dahulu
    formData.append(
      'file',
      fileBlob,
      req.file.originalname
    )

    // Tentukan jaringan IPFS Public
    formData.append('network', 'public')

    const response = await fetch(
      'https://uploads.pinata.cloud/v3/files',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${jwt}`
        },
        body: formData
      }
    )

    const result = await response.json()

    console.log('HASIL UPLOAD PINATA:', result)

    if (!response.ok) {
      console.error('UPLOAD GAGAL:', result)

      return res.status(500).json({
        error: 'Upload ke Pinata gagal.',
        details: result
      })
    }

    // Pastikan file benar-benar Public
    if (result.data.network !== 'public') {
      return res.status(500).json({
        error: 'File masih tersimpan sebagai Private.',
        network: result.data.network,
        cid: result.data.cid
      })
    }

    res.json({
      success: true,
      cid: result.data.cid,
      fileName: req.file.originalname,
      network: result.data.network
    })

  } catch (error) {
    console.error('KESALAHAN SERVER:', error)

    res.status(500).json({
      error: 'Terjadi kesalahan saat upload.'
    })
  }
})

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`)
})
