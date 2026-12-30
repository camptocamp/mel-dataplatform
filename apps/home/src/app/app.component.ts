import { Component, ChangeDetectionStrategy } from '@angular/core'

@Component({
  selector: 'mel-datahub-home-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class AppComponent {
  title = 'home'
}
