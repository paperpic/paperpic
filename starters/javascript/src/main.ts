import { PaperPic } from '@paperpic/core'
import '@paperpic/core/style.css'
import './style.css'

const pic = new PaperPic(document.querySelector<HTMLElement>('#viewer')!, {
  src: '/receipt.jpg',
  alt: 'A receipt',
})

// A photo the user picks replaces the sample
document.querySelector<HTMLInputElement>('#file')!.addEventListener('change', (event) => {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (file) {
    pic.setOptions({ src: file, alt: file.name })
  }
})

// The edited image, ready to send to your server
pic.on('apply', ({ blob }) => {
  document.querySelector('#result')!.textContent = `Edited image: ${blob.type}, ${Math.round(blob.size / 1024)} KB`
})
