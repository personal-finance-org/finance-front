import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideTestBase } from '../../../testing/providers';
import { MoneyInput } from './money-input';

@Component({
  imports: [MoneyInput, ReactiveFormsModule],
  template: '<input appMoney [formControl]="ctrl" />',
})
class Host {
  ctrl = new FormControl<number | null>(null);
}

describe('MoneyInput', () => {
  let fixture: ComponentFixture<Host>;
  let input: HTMLInputElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Host],
      providers: [...provideTestBase()],
    }).compileComponents();
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    input = fixture.nativeElement.querySelector('input');
  });

  it('should create', () => {
    expect(input).toBeTruthy();
  });

  it('muestra el valor del formulario con separador de miles', () => {
    fixture.componentInstance.ctrl.setValue(1250000);
    expect(input.value).toBe('1.250.000');
  });

  it('actualiza el formulario con un number al escribir', () => {
    input.value = '1250';
    input.dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.ctrl.value).toBe(1250);
  });
});
