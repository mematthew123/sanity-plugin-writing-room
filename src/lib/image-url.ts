const IMAGE_REF = /^image-([A-Za-z0-9]+)-(\d+x\d+)-([a-z]+)$/

export function imageSize(ref: string | undefined): {width: number; height: number} | null {
  const match = ref?.match(IMAGE_REF)
  if (!match) return null
  const [width, height] = match[2]!.split('x').map(Number)
  return width && height ? {width, height} : null
}

export function imageUrl(
  ref: string | undefined,
  {projectId, dataset}: {projectId: string; dataset: string},
  {width}: {width?: number} = {},
): string | null {
  const match = ref?.match(IMAGE_REF)
  if (!match) return null
  const [, id, dimensions, format] = match
  const params = new URLSearchParams({...(width && {w: String(width)}), auto: 'format', fit: 'max'})
  return `https://cdn.sanity.io/images/${projectId}/${dataset}/${id}-${dimensions}.${format}?${params}`
}
