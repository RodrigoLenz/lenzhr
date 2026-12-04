import { Component, input } from '@angular/core';

const paths: Record<string, string> = {
  home: 'M3 10 12 3l9 7v10H3zM9 20v-7h6v7',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  file: 'M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6',
  people: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4m-6-7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zm3-4a4 4 0 0 1 0 8',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-13a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
  clock: 'M12 8v4l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  search: 'm20 20-4-4m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0z',
  briefcase: 'M3 7h18v13H3zM8 7V4h8v3M3 12a21 21 0 0 0 18 0m-9 1v3',
  shield: 'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11zM9 12l2 2 4-4',
  settings: 'M12 3v3m0 12v3m9-9h-3M6 12H3m15.4-6.4-2 2m-8.8 8.8-2 2m12.8 0-2-2m-8.8-8.8-2-2M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0zm-3 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  calendar: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm2-2v4m10-4v4M3 10h18m-13 5h2m4 0h2',
  alert: 'M12 8v4m0 4v.1M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  cap: 'm2 10 10-5 10 5-10 5-10-5zm4 2v5c3 2 9 2 12 0v-5m4-2v6',
  chart: 'M3 3v18h18M8 17v-4m5 4V8m5 9v-6',
  wallet: 'M3 7h17v13H5a2 2 0 0 1-2-2V7zm0 0 13-4v4m4 5h2v4h-6v-4h4',
  chevron: 'm6 9 6 6 6-6',
  left: 'm15 18-6-6 6-6',
  right: 'm9 18 6-6-6-6',
  plus: 'M12 5v14M5 12h14',
  close: 'm6 6 12 12M18 6 6 18',
  check: 'm5 12 4 4L19 6',
  logout: 'M11 4H4v16h7m4-13 5 5-5 5m-5-5h10',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  edit: 'm14 6 4 4M4 20l4-.8L20 7l-4-4L4 15z',
  trash: 'M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5',
  filter: 'M4 7h16M7 12h10m-6 5h2',
  upload: 'M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4',
  download: 'M12 4v12m-5-5 5 5 5-5M4 16v4h16v-4',
  link: 'm10 13 4-4m-6 6-1 1a3 3 0 1 1-4-4l4-4a3 3 0 0 1 4 0m2 2a3 3 0 0 0 4 0l4-4a3 3 0 0 0-4-4l-1 1',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 8-3 9h18c0-1-3-2-3-9m-8 12a2 2 0 0 0 4 0',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
  grid: 'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z',
  refresh: 'M20 7v5h-5M4 17v-5h5m10-3a8 8 0 0 0-13-3m12 12a8 8 0 0 1-13-3',
  menu: 'M4 6h16M4 12h16M4 18h16'
};

@Component({
  selector: 'app-icon',
  template: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="paths[name()] || paths[\'file\']" /></svg>',
  styles: ':host{display:inline-flex;width:1.15em;height:1.15em;flex:none;vertical-align:middle}svg{width:100%;height:100%}'
})
export class IconComponent {
  readonly name = input.required<string>();
  protected readonly paths = paths;
}
