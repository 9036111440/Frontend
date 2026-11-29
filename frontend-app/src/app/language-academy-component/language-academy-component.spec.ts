import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LanguageAcademyComponent } from './language-academy-component';

describe('LanguageAcademyComponent', () => {
  let component: LanguageAcademyComponent;
  let fixture: ComponentFixture<LanguageAcademyComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LanguageAcademyComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(LanguageAcademyComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
