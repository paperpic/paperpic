import { PaperPic } from '@paperpic/core'
import { createPlayground } from 'playground-shared'

createPlayground({
  name: 'Vanilla',
  mount(stage, options, { onChange, onApply }) {
    const pic = new PaperPic(stage, options)
    // The playground is development-only; the instance helps debugging and e2e tests.
    ;(window as unknown as { paperpic: PaperPic }).paperpic = pic
    pic.on('change', onChange)
    pic.on('apply', onApply)

    return changed => pic.setOptions(changed)
  },
})
