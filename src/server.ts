import express from 'express'
import path from 'path'
import cors from 'cors'
import ResumeRoutes from './routes/ResumeRoutes'
import dotenv from 'dotenv'

dotenv.config()

const app = express()

const PORT = process.env.PORT

app.use(cors({ origin: process.env.FRONT_END_URL, credentials: true }))

const staticPath = path.join(process.cwd(), 'doc')
app.use('/static', express.static(staticPath))

app.use(express.json())

app.use('/api', ResumeRoutes)

app.listen(PORT, () => {
  console.log(`Server listen ${PORT} port.`)
})
