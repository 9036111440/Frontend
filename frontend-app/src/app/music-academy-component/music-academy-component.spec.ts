import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MusicAcademyComponent } from './music-academy-component';

describe('MusicAcademyComponent', () => {
  let component: MusicAcademyComponent;
  let fixture: ComponentFixture<MusicAcademyComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MusicAcademyComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(MusicAcademyComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
