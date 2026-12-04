import type { ExportedImage } from '@paperpic/react'
import type { ChangeEvent } from 'react'
import { PaperPic } from '@paperpic/react'
import { useState } from 'react'

export function App() {
  const [result, setResult] = useState('')
  const [image, setImage] = useState<{ alt: string, src: string | File }>({ src: '/receipt.jpg', alt: 'A receipt' })

  // A photo the user picks replaces the sample
  function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) {
      setImage({ src: file, alt: file.name })
    }
  }

  // The edited image, ready to send to your server
  function onApply({ blob }: ExportedImage) {
    setResult(`Edited image: ${blob.type}, ${Math.round(blob.size / 1024)} KB`)
  }

  return (
    <main>
      <h1>PaperPic</h1>
      <p>Press Edit to straighten, crop and clean up the receipt, or choose a photo of your own.</p>
      <input type="file" accept="image/*" onChange={choose} />
      <div className="viewer">
        <PaperPic src={image.src} alt={image.alt} onApply={onApply} />
      </div>
      <output>{result}</output>
    </main>
  )
}
