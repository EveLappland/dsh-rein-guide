import fs from 'node:fs'
import path from 'node:path'

export function writeTextFile(file, text) {
  const directory = path.dirname(file)
  fs.mkdirSync(directory, { recursive: true })
  const temporary = path.join(directory, `.${path.basename(file)}.${process.pid}.${Date.now()}.tmp`)
  fs.writeFileSync(temporary, text, 'utf8')
  try {
    fs.renameSync(temporary, file)
  } catch {
    try {
      fs.writeFileSync(file, text, 'utf8')
    } finally {
      try {
        fs.unlinkSync(temporary)
      } catch {
        // The temporary file may already be gone.
      }
    }
  }
}

export function readTextFile(file) {
  try {
    return fs.readFileSync(file, 'utf8')
  } catch (error) {
    if (error && error.code === 'ENOENT') return null
    throw error
  }
}
