import {
  Component,
  ElementRef,
  EventEmitter,
  inject,
  Input,
  OnDestroy,
  OnInit,
  Output,
  ChangeDetectionStrategy,
} from '@angular/core'
import { CatalogRecord, Keyword, propagateToDocumentOnly } from 'geonetwork-ui'
import { fromEvent, Subscription } from 'rxjs'

@Component({
  selector: 'mel-datahub-results-list-item',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '',
})
export class ResultsListItemComponent implements OnInit, OnDestroy {
  protected elementRef = inject(ElementRef)

  @Input() record: CatalogRecord
  @Input() linkHref: string = null
  @Output() mdSelect = new EventEmitter<CatalogRecord>()
  @Output() keyword = new EventEmitter<Keyword>()
  subscription = new Subscription()

  get shownOrganization() {
    return this.record?.ownerOrganization
  }

  get creationDate() {
    return this.record?.recordCreated?.toLocaleDateString('fr')
  }

  get keywords() {
    return this.record?.keywords?.filter(
      (keyword) =>
        keyword.type !== 'place' && keyword.thesaurus?.name !== 'Catégories'
    )
  }

  ngOnInit(): void {
    this.subscription.add(
      fromEvent(this.elementRef.nativeElement, 'click').subscribe(
        (event: Event) => {
          event.preventDefault()
          propagateToDocumentOnly(event)
          this.mdSelect.emit(this.record)
        }
      )
    )
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe()
  }

  onKeywordClick(keyword: Keyword, event: Event) {
    event.preventDefault()
    event.stopPropagation()
    this.keyword.emit(keyword)
  }
}
