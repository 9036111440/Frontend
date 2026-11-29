import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CareerWorkspace } from './career-workspace';

describe('CareerWorkspace', () => {
  let component: CareerWorkspace;
  let fixture: ComponentFixture<CareerWorkspace>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CareerWorkspace],
    }).compileComponents();

    fixture = TestBed.createComponent(CareerWorkspace);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
