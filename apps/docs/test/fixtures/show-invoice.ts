import { PaperPic } from '@paperpic/core'
import '@paperpic/core/style.css'

async function upload(blob: Blob, type: string) {
  const body = new FormData()
  body.append('file', blob, `document.${type.split('/')[1]}`)
  const response = await fetch('/api/documents/42', { method: 'PUT', body })
  if (!response.ok) {
    throw new Error(`The upload failed with status ${response.status}`)
  }
}

/** The JavaScript of the Upload to a server example, in the function that the Testing guide tests. */
export function showInvoice(viewer: HTMLElement, status: Element): PaperPic {
  const pic = new PaperPic(viewer, {
    src: '/documents/42.jpg',
    alt: 'Invoice 42',
    maxOutputSize: 3000,
  })

  pic.on('apply', async ({ blob, type }) => {
    status.textContent = 'Saving…'
    try {
      await upload(blob, type)
      status.textContent = 'Saved'
    }
    catch {
      status.textContent = 'The document could not be saved'
    }
  })

  return pic
}
