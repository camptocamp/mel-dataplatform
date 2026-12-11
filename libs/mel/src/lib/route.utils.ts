import { CatalogRecord } from 'geonetwork-ui'

export const DATAHUB_ROOT = '/catalogue'
export const DATAHUB_ROUTE_DATASET = 'dataset'
export const DATAHUB_ROUTE_SEARCH = 'search'

// templates for RECORD_DATASET_URL_TOKEN (expects the replacement key ${uuid})
// relative to the base href of the catalogue app
export const DATAHUB_RECORD_DATASET_URL = `${DATAHUB_ROUTE_DATASET}/\${uuid}`
// absolute, for apps living outside of the catalogue (e.g. home)
export const HOME_RECORD_DATASET_URL = `${DATAHUB_ROOT}/${DATAHUB_RECORD_DATASET_URL}`

// MEL only handles records of kind 'dataset'
export function getRecordUrl(
  urlTemplate: string | null,
  record: CatalogRecord
): string | null {
  if (!urlTemplate) return null
  return urlTemplate.replace('${uuid}', record.uniqueIdentifier)
}

export function goFromHomeToRecord(record: CatalogRecord) {
  window.location.assign(getRecordUrl(HOME_RECORD_DATASET_URL, record))
}

export function goFromHomeToSearch(query: string) {
  window.location.assign(`${DATAHUB_ROOT}/${DATAHUB_ROUTE_SEARCH}?q=${query}`)
}
