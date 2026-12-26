import { isAndroidApp } from './system'

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve((reader.result as string).split(',')[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

/** Gives the listener a file. The Android app can't download, so it offers the share sheet instead. */
export async function saveFile(name: string, content: Blob) {
  if (isAndroidApp) {
    const [{ Directory, Filesystem }, { Share }] = await Promise.all([
      import('@capacitor/filesystem'),
      import('@capacitor/share'),
    ])
    const { uri } = await Filesystem.writeFile({ path: name, data: await toBase64(content), directory: Directory.Cache })
    // Closing the share sheet without choosing anything is reported as an error.
    await Share.share({ files: [uri] }).catch(() => {})
    return
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(content)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}
