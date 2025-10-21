import express from 'express'
import { createPDF } from '../controllers/createPDF'
import { downloadPDF } from '../controllers/downloadPDF'
import multer from 'multer'

const router = express.Router()

const storage = multer.memoryStorage()
const upload = multer({ storage: storage })

router.post('/createResume', upload.single('photo'), createPDF)
router.get('/download', downloadPDF)

export default router
