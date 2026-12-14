import { CommonModule } from '@angular/common'
import { ChangeDetectionStrategy, Component, inject } from '@angular/core'
import {
  MelPaginationButtonsComponent,
  ResultsListGridComponent,
} from '@mel-dataplatform/mel'
import { TranslateDirective } from '@ngx-translate/core'
import {
  RouterFacade,
  SearchFacade,
  SearchService,
  SpinningLoaderComponent,
} from 'geonetwork-ui'

@Component({
  selector: 'mel-datahub-search-results',
  templateUrl: './search-results.component.html',
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    TranslateDirective,
    SpinningLoaderComponent,
    ResultsListGridComponent,
    MelPaginationButtonsComponent,
  ],
})
export class SearchResultsComponent {
  protected searchFacade = inject(SearchFacade)
  protected searchService = inject(SearchService)
  protected routerFacade = inject(RouterFacade)

  pageSize = 18
  totalPages_: number
  currentPage_: number

  constructor() {
    this.searchFacade.setPageSize(this.pageSize)
    this.searchFacade.currentPage$.subscribe((page) => {
      this.currentPage_ = page
    })
    this.searchFacade.totalPages$.subscribe((total) => {
      this.totalPages_ = total
    })
  }

  // Paginable API
  get isFirstPage() {
    return this.currentPage_ === 1
  }
  get isLastPage() {
    return this.currentPage_ === this.totalPages_
  }
  get pagesCount() {
    return this.totalPages_
  }
  get currentPage() {
    return this.currentPage_
  }
  goToPage(page: number) {
    this.searchService.setPage(page)
  }
  goToNextPage() {
    this.searchService.setPage(this.currentPage_ + 1)
  }
  goToPrevPage() {
    this.searchService.setPage(this.currentPage_ - 1)
  }
}
