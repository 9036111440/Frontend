import { TestBed } from '@angular/core/testing';

import { MusicAcademyService } from './music-academy.service';

describe('MusicAcademyService', () => {
  let service: MusicAcademyService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MusicAcademyService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
