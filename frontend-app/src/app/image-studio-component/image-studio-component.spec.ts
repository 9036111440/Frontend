import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ImageStudioComponent } from './image-studio-component';

describe('ImageStudioComponent', () => {
  let component: ImageStudioComponent;
  let fixture: ComponentFixture<ImageStudioComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ImageStudioComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ImageStudioComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
