import {
  DATA_FILES,
  DataFileError,
  parseLibrary,
  parseManifest,
  type Library,
} from '../data-schema/library'

/**
 * Fetches `data/` at startup. The files are static assets rather than bundled
 * modules so a fork can edit them without a rebuild (SPEC.md §3).
 */
export async function loadData(base = import.meta.env.BASE_URL): Promise<Library> {
  const fetchJson = async (file: string): Promise<unknown> => {
    let response: Response
    try {
      response = await fetch(`${base}data/${file}`)
    } catch {
      throw new DataFileError(file, 'could not be fetched')
    }
    if (!response.ok) throw new DataFileError(file, `HTTP ${response.status}`)
    try {
      return await response.json()
    } catch {
      throw new DataFileError(file, 'is not valid JSON')
    }
  }

  const manifestRaw = await fetchJson(DATA_FILES.manifest)
  const files = [
    ...Object.values(DATA_FILES).filter((f) => f !== DATA_FILES.manifest),
    ...parseManifest(manifestRaw).phases,
  ]
  const bodies = await Promise.all(files.map(fetchJson))
  const raw: Record<string, unknown> = { [DATA_FILES.manifest]: manifestRaw }
  files.forEach((file, i) => (raw[file] = bodies[i]))
  return parseLibrary(raw)
}
