import { TestBed } from '@angular/core/testing';

import { LanguageAcademyService } from './language-academy.service';

describe('LanguageAcademyService', () => {
  let service: LanguageAcademyService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(LanguageAcademyService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
