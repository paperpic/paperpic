import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { translations } from '../.vitepress/config/locales'

// Bing flags a description outside 25 to 160 characters, and Google cuts it at about 155 (S22).
const MIN = 25
const MAX = 155

const docs = fileURLToPath(new URL('..', import.meta.url))
const folders = readdirSync(`${docs}/src`, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && entry.name !== 'public')
  .map(entry => entry.name)

function descriptionOf(file: string) {
  const frontmatter = readFileSync(file, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? ''
  const value = frontmatter.match(/^description: (.*)$/m)?.[1]?.trim()
  if (value === undefined)
    return undefined
  return value.startsWith('"')
    ? JSON.parse(value) as string
    : value
}

function outOfRange(text: string | undefined) {
  const length = text === undefined
    ? 0
    : [...text].length
  return length < MIN || length > MAX
    ? length
    : undefined
}

describe.each(folders)('%s', (folder) => {
  it(`gives every page a description of ${MIN} to ${MAX} characters`, () => {
    const wrong = readdirSync(`${docs}/src/${folder}`, { recursive: true, encoding: 'utf8' })
      .filter(file => file.endsWith('.md'))
      .map(file => [
        file.replaceAll('\\', '/'),
        outOfRange(descriptionOf(`${docs}/src/${folder}/${file}`)),
      ])
      .filter(([, length]) => length !== undefined)

    expect(wrong).toEqual([])
  })
})

it(`gives the site a description of ${MIN} to ${MAX} characters in every language`, () => {
  const wrong = Object.entries(translations)
    .map(([key, locale]) => [
      key,
      outOfRange(locale.description),
    ])
    .filter(([, length]) => length !== undefined)

  expect(wrong).toEqual([])
})
