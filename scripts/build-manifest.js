import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const TARGET = process.argv[2] || 'chrome'
const PLATFORM_PREFIX = `__${TARGET}__`

console.log(`Building manifest for target: ${TARGET}`)

const srcPath = path.resolve(__dirname, '../src/manifest.json')
const distPath = path.resolve(__dirname, `../dist/${TARGET}/manifest.json`)
const packagePath = path.resolve(__dirname, '../package.json')

fs.mkdirSync(path.dirname(distPath), { recursive: true })

const manifestSource = JSON.parse(fs.readFileSync(srcPath, 'utf-8'))
const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf-8'))

function processManifest(obj) {
  if (Array.isArray(obj)) {
    return obj.map((item) => processManifest(item))
  }

  if (obj && typeof obj === 'object') {
    const result = {}
    const keys = Object.keys(obj)

    keys.forEach((key) => {
      if (!key.startsWith('__')) {
        result[key] = processManifest(obj[key])
      }
    })

    keys.forEach((key) => {
      if (key.startsWith(PLATFORM_PREFIX)) {
        const cleanKey = key.replace(PLATFORM_PREFIX, '')
        result[cleanKey] = processManifest(obj[key])
      }
    })

    return result
  }

  return obj
}

const finalManifest = processManifest(manifestSource)

finalManifest.version = packageJson.version
console.log(`Using version ${packageJson.version} from package.json`)

fs.writeFileSync(distPath, JSON.stringify(finalManifest, null, 2))
console.log(`Manifest written to ${distPath}`)
