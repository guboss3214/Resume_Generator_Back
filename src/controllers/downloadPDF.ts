import { Request, Response } from 'express'
import path from 'path'
import fs from 'fs'

export const downloadPDF = (req: Request, res: Response) => {
  try {
    const fileName = req.query.file as string

    if (!fileName) {
      return res.status(400).send('Filename is required')
    }

    if (fileName.includes('..')) {
      return res.status(403).send('Invalid filename')
    }

    const filePath = path.join(process.cwd(), 'doc', fileName)

    if (fs.existsSync(filePath)) {
      res.download(filePath, fileName, (err) => {
        if (err) {
          console.error('Error downloading file:', err)
          res.status(500).send('Could not download the file.')
        }
      })
    } else {
      res.status(404).send('File not found.')
    }
  } catch (error: unknown) {
    console.error(error)
    res.status(500).send('Server error')
  }
}
