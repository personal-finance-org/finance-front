import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Loading } from '../services/loading';
import { loadingInterceptor } from './loading.interceptor';

describe('loadingInterceptor', () => {
  it('marca el loader ocupado durante la petición', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([loadingInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    const loading = TestBed.inject(Loading);
    TestBed.inject(HttpClient).get('/x').subscribe();
    expect(loading.busy()).toBe(true);
    TestBed.inject(HttpTestingController).expectOne('/x').flush({});
    expect(loading.busy()).toBe(false);
  });
});
