import { Request, Response } from 'express'
import path from 'path'
const PDFDocument = require('pdfkit')
const fs = require('fs')

interface ResumeData {
  fullname: string
  jobTitle: string
  summary: string
  skills: string
  workExperience: string
  email: string
  phone: string
  address: string
  education: string
  additionalInfo: string
  references: string
}

export const createPDF = async (req: Request, res: Response) => {
  try {
    const {
      fullname,
      jobTitle,
      summary,
      skills,
      workExperience,
      email,
      phone,
      address,
      education,
      additionalInfo,
      references,
    } = req.body as ResumeData

    const photo = req.file

    const splitFullName = fullname.split(' ').join('_')
    const splitJobTitle = jobTitle.split(' ').join('_')
    const docDir = path.join(process.cwd(), 'doc')
    if (!fs.existsSync(docDir)) {
      fs.mkdirSync(docDir)
    }
    const fileName = `${splitFullName}_${splitJobTitle}.pdf`
    const filePath = path.join(docDir, fileName)

    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 40, bottom: 40, left: 50, right: 50 },
    })

    const fontPath = path.join(process.cwd(), 'fonts')
    doc.registerFont(
      'NotoSans-Regular',
      path.join(fontPath, 'NotoSans-Regular.ttf')
    )
    doc.registerFont('NotoSans-Bold', path.join(fontPath, 'NotoSans-Bold.ttf'))

    await new Promise<void>((resolve, reject) => {
      const stream = fs.createWriteStream(filePath)
      doc.pipe(stream)

      const primaryColor = '#2980B9'
      const secondaryColor = '#2C3E50'
      const textColor = '#34495E'
      const lightTextColor = '#7F8C8D'
      const pillColor = '#ECF0F1'
      const pillTextColor = '#2C3E50'

      const pageMargins = { top: 40, bottom: 40, left: 50, right: 50 }
      const contentWidth = doc.page.width - pageMargins.left - pageMargins.right

      const addSectionHeader = (
        title: string,
        x: number,
        y: number,
        width: number
      ) => {
        doc
          .font('NotoSans-Bold')
          .fontSize(14)
          .fillColor(secondaryColor)
          .text(title, x, y, { width })

        doc.moveDown(0.5)

        doc
          .strokeColor(primaryColor)
          .lineWidth(2)
          .moveTo(x, doc.y)
          .lineTo(x + width, doc.y)
          .stroke()

        doc.moveDown(0.75)
        return doc.y
      }

      const drawSkillPills = (
        skillsString: string,
        startX: number,
        startY: number,
        maxWidth: number
      ) => {
        if (!skillsString) return startY
        const skillsList = skillsString
          .split(',')
          .map((skill) => skill.trim())
          .filter((skill) => skill.length > 0)

        const pillHeight = 18
        const pillPaddingX = 8
        const pillPaddingY = 4
        const pillMargin = 5
        let currentX = startX
        let currentY = startY

        doc.font('NotoSans-Bold').fontSize(8)

        skillsList.forEach((skill) => {
          const textWidth = doc.widthOfString(skill)
          const pillWidth = textWidth + pillPaddingX * 2

          if (currentX + pillWidth > startX + maxWidth) {
            currentX = startX
            currentY += pillHeight + pillMargin
          }

          doc
            .roundedRect(
              currentX,
              currentY,
              pillWidth,
              pillHeight,
              pillHeight / 2
            )
            .fill(pillColor)
          doc
            .fillColor(pillTextColor)
            .text(skill, currentX + pillPaddingX, currentY + pillPaddingY, {
              width: textWidth,
              height: pillHeight - pillPaddingY,
              lineBreak: false,
            })
          currentX += pillWidth + pillMargin
        })
        return currentY + pillHeight + 20
      }

      let headerY = pageMargins.top
      const photoSize = 80

      doc
        .font('NotoSans-Bold')
        .fontSize(30)
        .fillColor(secondaryColor)
        .text(fullname, pageMargins.left, headerY + 10, {
          width: contentWidth - photoSize - 20,
        })
      doc.moveDown(0.3)
      doc
        .font('NotoSans-Regular')
        .fontSize(18)
        .fillColor(primaryColor)
        .text(jobTitle, pageMargins.left, doc.y)

      if (photo && photo.buffer) {
        try {
          const photoX = doc.page.width - pageMargins.right - photoSize
          const photoY = headerY
          doc.save()
          doc
            .circle(
              photoX + photoSize / 2,
              photoY + photoSize / 2,
              photoSize / 2
            )
            .clip()
          doc.image(photo.buffer, photoX, photoY, {
            width: photoSize,
            height: photoSize,
            align: 'center',
            valign: 'center',
          })
          doc.restore()
        } catch (e) {
          console.error('Failed to add photo buffer to PDF', e)
        }
      }

      let currentY = Math.max(doc.y, headerY + photoSize) + 20

      doc
        .strokeColor('#E0E0E0')
        .lineWidth(1)
        .moveTo(pageMargins.left, currentY)
        .lineTo(doc.page.width - pageMargins.right, currentY)
        .stroke()
      currentY += 20

      // --- 2. PROFILE (Full Width) ---
      currentY = addSectionHeader(
        'PROFILE',
        pageMargins.left,
        currentY,
        contentWidth
      )
      doc
        .font('NotoSans-Regular')
        .fontSize(10)
        .fillColor(textColor)
        .text(summary.replace(/\r/g, ''), pageMargins.left, currentY, {
          width: contentWidth,
          lineGap: 4,
          align: 'left',
        })
      currentY = doc.y + 25

      // --- 3. TWO-COLUMN LAYOUT START ---
      const columnGap = 30
      const leftColumnX = pageMargins.left
      const leftColumnWidth = contentWidth * 0.65 - columnGap / 2
      const rightColumnX = leftColumnX + leftColumnWidth + columnGap
      const rightColumnWidth = contentWidth * 0.35 - columnGap / 2

      let leftY = currentY
      let rightY = currentY

      // CONTACT
      rightY = addSectionHeader(
        'CONTACT',
        rightColumnX,
        rightY,
        rightColumnWidth
      )
      doc
        .font('NotoSans-Bold')
        .fontSize(10)
        .fillColor(textColor)
        .text('Phone:', rightColumnX, rightY)
      doc
        .font('NotoSans-Regular')
        .fillColor(lightTextColor)
        .text(phone, { indent: 4, continued: false })
      doc.moveDown(0.5)
      doc
        .font('NotoSans-Bold')
        .fontSize(10)
        .fillColor(textColor)
        .text('Email:', rightColumnX, doc.y)
      doc
        .font('NotoSans-Regular')
        .fillColor(lightTextColor)
        .text(email, { indent: 4, continued: false })
      doc.moveDown(0.5)
      if (address) {
        doc
          .font('NotoSans-Bold')
          .fontSize(10)
          .fillColor(textColor)
          .text('Location:', rightColumnX, doc.y)
        doc
          .font('NotoSans-Regular')
          .fillColor(lightTextColor)
          .text(address, { indent: 4, continued: false })
      }
      rightY = doc.y + 20

      // SKILLS
      rightY = addSectionHeader(
        'SKILLS',
        rightColumnX,
        rightY,
        rightColumnWidth
      )
      rightY = drawSkillPills(skills, rightColumnX, rightY, rightColumnWidth)

      // REFERENCES (Optional, fits well here)
      if (references) {
        rightY = addSectionHeader(
          'REFERENCES',
          rightColumnX,
          rightY,
          rightColumnWidth
        )
        doc
          .font('NotoSans-Regular')
          .fontSize(10)
          .fillColor(textColor)
          .text(references.replace(/\r/g, ''), rightColumnX, rightY, {
            width: rightColumnWidth,
            lineGap: 4,
          })
        rightY = doc.y + 20
      }

      // WORK EXPERIENCE
      leftY = addSectionHeader(
        'WORK EXPERIENCE',
        leftColumnX,
        leftY,
        leftColumnWidth
      )
      doc
        .font('NotoSans-Regular')
        .fontSize(10)
        .fillColor(textColor)
        .text(workExperience.replace(/\r/g, ''), leftColumnX, leftY, {
          width: leftColumnWidth,
          lineGap: 4,
        })
      leftY = doc.y + 20

      // EDUCATION
      leftY = addSectionHeader('EDUCATION', leftColumnX, leftY, leftColumnWidth)

      const cleanedEducation = education.replace(/\r/g, '')
      const entries = cleanedEducation
        .split('\n')
        .filter((e) => e.trim().length > 0)

      const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/g

      doc.font('NotoSans-Regular').fontSize(10).fillColor(textColor)

      let currentListY = leftY

      if (entries.length > 1) {
        entries.forEach((entry) => {
          const bulletX = leftColumnX
          const textX = leftColumnX + 15
          const textWidth = leftColumnWidth - 15

          doc.circle(bulletX + 3, currentListY + 6, 2.5).fill(textColor)

          let lastIndex = 0
          let match
          urlRegex.lastIndex = 0
          let isFirstChunk = true

          while ((match = urlRegex.exec(entry)) !== null) {
            const beforeText = entry.substring(lastIndex, match.index)
            const linkText = match[0]
            const linkURL = linkText.startsWith('www.')
              ? `http://${linkText}`
              : linkText

            if (beforeText.length > 0) {
              doc.text(
                beforeText,
                isFirstChunk ? textX : undefined,
                isFirstChunk ? currentListY : undefined,
                {
                  width: isFirstChunk ? textWidth : undefined,
                  lineGap: 4,
                  continued: true,
                }
              )
              isFirstChunk = false
            }

            doc.fillColor(primaryColor).text(linkText, {
              link: linkURL,
              underline: true,
              continued: true,
            })
            doc.fillColor(textColor)

            lastIndex = match.index + linkText.length
          }

          const remainingText = entry.substring(lastIndex)
          doc.text(
            remainingText,
            isFirstChunk ? textX : undefined,
            isFirstChunk ? currentListY : undefined,
            {
              width: isFirstChunk ? textWidth : undefined,
              lineGap: 4,
              continued: false,
            }
          )

          currentListY = doc.y + 5
        })

        leftY = currentListY + 15
      } else if (entries.length === 1) {
        const entry = entries[0]
        let lastIndex = 0
        let match
        urlRegex.lastIndex = 0
        let isFirstChunk = true

        while ((match = urlRegex.exec(entry)) !== null) {
          const beforeText = entry.substring(lastIndex, match.index)
          const linkText = match[0]
          const linkURL = linkText.startsWith('www.')
            ? `http://${linkText}`
            : linkText

          if (beforeText.length > 0) {
            doc.text(
              beforeText,
              isFirstChunk ? leftColumnX : undefined,
              isFirstChunk ? leftY : undefined,
              {
                width: isFirstChunk ? leftColumnWidth : undefined,
                lineGap: 4,
                continued: true,
              }
            )
            isFirstChunk = false
          }

          doc.fillColor(primaryColor).text(linkText, {
            link: linkURL,
            underline: true,
            continued: true,
          })
          doc.fillColor(textColor)

          lastIndex = match.index + linkText.length
        }

        const remainingText = entry.substring(lastIndex)
        doc.text(
          remainingText,
          isFirstChunk ? leftColumnX : undefined,
          isFirstChunk ? leftY : undefined,
          {
            width: isFirstChunk ? leftColumnWidth : undefined,
            lineGap: 4,
            continued: false,
          }
        )

        leftY = doc.y + 20
      }

      if (additionalInfo) {
        leftY = addSectionHeader(
          'ADDITIONAL INFO',
          leftColumnX,
          leftY,
          leftColumnWidth
        )
        doc
          .font('NotoSans-Regular')
          .fontSize(10)
          .fillColor(textColor)
          .text(additionalInfo.replace(/\r/g, ''), leftColumnX, leftY, {
            width: leftColumnWidth,
            lineGap: 4,
          })
        leftY = doc.y + 20
      }

      doc.y = Math.max(leftY, rightY)
      doc.end()

      stream.on('finish', () => {
        console.log(`PDF created successfully at: ${filePath}`)
        resolve()
      })
      stream.on('error', (err: Error) => {
        reject(err)
      })
    })

    res.status(200).json({ message: 'PDF created', path: fileName })
  } catch (error) {
    console.log(error)
    res.status(500).send('An Error when creating PDF')
  }
}
