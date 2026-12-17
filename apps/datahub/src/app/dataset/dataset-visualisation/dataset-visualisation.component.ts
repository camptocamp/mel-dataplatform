import { CommonModule } from '@angular/common'
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  Input,
  OnDestroy,
  OnInit,
  viewChild,
} from '@angular/core'
import { MatTabsModule } from '@angular/material/tabs'
import { MelButtonComponent } from '@mel-dataplatform/mel'
import { TranslateDirective, TranslatePipe } from '@ngx-translate/core'
import {
  DataService,
  DataViewShareComponent,
  DatavizConfigModel,
  getIsMobile,
  MdViewFacade,
  PlatformServiceInterface,
} from 'geonetwork-ui'
import {
  BehaviorSubject,
  catchError,
  combineLatest,
  map,
  of,
  startWith,
  Subscription,
  switchMap,
} from 'rxjs'
import { MelDataViewComponent } from './data-view/data-view.component'
import { MelMapViewComponent } from './map-view/map-view.component'
import { PreviewMdViewFacade } from './preview-md-view.facade'

@Component({
  selector: 'mel-datahub-dataset-visualisation',
  templateUrl: './dataset-visualisation.component.html',
  styles: `
    @media only screen and (max-width: 639px) {
      /*hide chart tab on mobile*/
      ::ng-deep .mat-mdc-tab.mdc-tab:nth-child(3) {
        display: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    MatTabsModule,
    TranslateDirective,
    TranslatePipe,
    DataViewShareComponent,
    MelButtonComponent,
    MelMapViewComponent,
    MelDataViewComponent,
  ],
  // the map preview only shows WMS/WMTS sources
  providers: [{ provide: MdViewFacade, useClass: PreviewMdViewFacade }],
})
export class DatasetVisualisationComponent implements OnInit, OnDestroy {
  public mdViewFacade = inject(MdViewFacade)
  private dataService: DataService = inject(DataService)
  private platformServiceInterface: PlatformServiceInterface = inject(
    PlatformServiceInterface
  )
  private cdr: ChangeDetectorRef = inject(ChangeDetectorRef)

  mapView = viewChild<MelMapViewComponent>('mapView')
  tableView = viewChild<MelDataViewComponent>('tableView')
  chartView = viewChild<MelDataViewComponent>('chartView')

  @Input()
  set recordUuid(value: string) {
    if (value !== this.recordUuid$.value) this.userSelectedView = null
    this.recordUuid$.next(value)
  }
  get recordUuid(): string {
    return this.recordUuid$.value
  }
  private recordUuid$ = new BehaviorSubject<string>(null)

  hasConfig = false
  savingStatus: 'idle' | 'saving' | 'saved' | 'error' = 'idle'
  displaySource = false
  views = ['map', 'table', 'chart']
  datavizConfig = null

  private readonly TAB_INDICES = {
    map: 0,
    table: 1,
    chart: 2,
    stac: 3,
  } as const

  private readonly VIEW_PRIORITY = ['map', 'table', 'stac'] as const

  subscription: Subscription
  selectedView$ = new BehaviorSubject(null)
  selectedIndex$ = new BehaviorSubject(0)
  private userSelectedView: string = null

  private mapAvailable$ = combineLatest([
    this.mdViewFacade.mapApiLinks$,
    this.mdViewFacade.geoDataLinksWithGeometry$,
  ]).pipe(
    map(
      ([mapApiLinks, geoDataLinksWithGeometry]) =>
        mapApiLinks?.length > 0 || geoDataLinksWithGeometry?.length > 0
    )
  )

  displayMap$ = this.mapAvailable$.pipe(startWith(false))

  displayData$ = combineLatest([
    this.mdViewFacade.dataLinks$,
    this.mdViewFacade.geoDataLinks$,
  ]).pipe(
    map(
      ([dataLinks, geoDataLinks]) =>
        dataLinks?.length > 0 || geoDataLinks?.length > 0
    )
  )

  isMobile$ = getIsMobile()

  config$ = this.recordUuid$.pipe(
    switchMap((uuid) => {
      if (!uuid) return of(null)
      return this.platformServiceInterface.getRecordAttachments(uuid)
    }),
    map((attachments) => {
      return attachments?.find((att) => att.fileName === 'datavizConfig.json')
    }),
    switchMap((configAttachment) => {
      return configAttachment
        ? this.platformServiceInterface.getFileContent(configAttachment.url)
        : of(null)
    }),
    map((config) => {
      return config?.source && typeof config.source.url === 'string'
        ? ({
            ...config,
            source: {
              ...config.source,
              url: new URL(config.source.url as string),
            },
          } as DatavizConfigModel)
        : (config as DatavizConfigModel)
    }),
    catchError(() => of(null))
  )

  displayDatavizConfig$ = combineLatest([
    this.platformServiceInterface.getMe(),
    this.mdViewFacade.metadata$,
  ]).pipe(
    map(([userInfo, metadata]) => {
      const isAdmin =
        userInfo?.profile === 'Administrator' ||
        userInfo?.username ===
          (metadata?.extras?.['ownerInfo'] as string).split('|')[0]
      const isPublished = metadata?.extras?.['isPublishedToAll']
      return isAdmin && isPublished
    })
  )

  ngOnInit(): void {
    // wait for the map availability: do not choose another view first
    this.subscription = combineLatest([
      this.mapAvailable$,
      this.displayData$,
      this.config$,
      this.isMobile$,
    ])
      .pipe(
        map(([displayMap, displayData, config, isMobile]) => {
          const availableViews = this.getAvailableViews(
            displayMap,
            displayData,
            isMobile
          )
          const selectedView = this.determineView(config, availableViews)
          return { selectedView, config }
        })
      )
      .subscribe(({ selectedView, config }) => {
        this.applyViewConfiguration(selectedView, config)
      })
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe()
    }
  }

  private getAvailableViews(
    displayMap: boolean,
    displayData: boolean,
    isMobile: boolean
  ): Set<string> {
    const views = new Set<string>()
    if (displayMap) views.add('map')
    if (displayData) {
      views.add('table')
      if (!isMobile) views.add('chart')
    }
    return views
  }

  private determineView(
    config: DatavizConfigModel | null,
    availableViews: Set<string>
  ): string | null {
    if (availableViews.has(this.userSelectedView)) {
      return this.userSelectedView
    } else if (config && availableViews.has(config.view)) {
      return config.view
    } else {
      return this.getDefaultView(availableViews)
    }
  }

  private getDefaultView(availableViews: Set<string>): string | null {
    for (const view of this.VIEW_PRIORITY) {
      if (availableViews.has(view)) {
        return view
      }
    }
    return null
  }

  private applyViewConfiguration(
    view: string | null,
    config: DatavizConfigModel | null
  ): void {
    const tabIndex = view ? this.TAB_INDICES[view] : this.TAB_INDICES.map

    this.selectedView$.next(view)
    this.selectedIndex$.next(tabIndex)

    this.datavizConfig = config
  }

  saveDatavizConfig() {
    this.savingStatus = 'saving'
    const views = {
      map: this.mapView,
      table: this.tableView,
      chart: this.chartView,
    }
    const view = this.selectedView$.value
    const config: DatavizConfigModel = views[view]?.()?.getDatavizConfig() ?? {
      view,
      source: null,
    }
    const fileConfig = this.dataService.writeConfigAsJSON(config)
    this.platformServiceInterface
      .attachFileToRecord(this.recordUuid, fileConfig, true)
      .subscribe({
        next: () => {
          this.savingStatus = 'saved'
          this.cdr.detectChanges()
          setTimeout(() => {
            this.savingStatus = 'idle'
            this.cdr.detectChanges()
          }, 2000)
        },
        error: () => {
          this.savingStatus = 'error'
          this.cdr.detectChanges()
          setTimeout(() => {
            this.savingStatus = 'idle'
            this.cdr.detectChanges()
          }, 3000)
        },
      })
  }

  onTabIndexChange(index: number): void {
    if (index === this.selectedIndex$.value) return
    const view = this.views[index]
    this.userSelectedView = view
    this.selectedIndex$.next(index)
    this.selectedView$.next(view)
  }
}
