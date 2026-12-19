import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CompanyCardComponent } from './company-card.component';
import { inputBinding, signal } from '@angular/core';
import { Company } from '../company-list/company';

describe('CompanyCardComponent', () => {
  let component: CompanyCardComponent;
  let fixture: ComponentFixture<CompanyCardComponent>;

  beforeEach(async () => {
    const company = signal<Company>({ _id: '1', count: 10, users: [] });

    await TestBed.configureTestingModule({
      imports: [CompanyCardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CompanyCardComponent, {
      bindings: [inputBinding('company', company)],
    });
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
