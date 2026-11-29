import { TestBed } from '@angular/core/testing';

import { ImageStudioService } from './image-studio.service';

describe('ImageStudioService', () => {
  let service: ImageStudioService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ImageStudioService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
