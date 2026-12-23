import { Injectable } from '@angular/core'
import { DatasetOnlineResource, MdViewFacade } from 'geonetwork-ui'
import { map, Observable, of, shareReplay } from 'rxjs'

const MAP_PREVIEW_PROTOCOLS = ['wms', 'wmts']

/**
 * MEL rule: the map preview only shows WMS and WMTS sources.
 * This facade is provided to the dataset preview only: it hides every other
 * link from the map view (and the map tab when there are none).
 * The table and chart views keep all links.
 */
@Injectable()
export class PreviewMdViewFacade extends MdViewFacade {
  override mapApiLinks$: Observable<DatasetOnlineResource[]> =
    this.mapApiLinks$.pipe(
      map((links) =>
        links.filter(
          (link) =>
            link.type === 'service' &&
            MAP_PREVIEW_PROTOCOLS.includes(link.accessServiceProtocol)
        )
      ),
      shareReplay(1)
    )
  override geoDataLinksWithGeometry$: Observable<DatasetOnlineResource[]> = of(
    []
  )
}
