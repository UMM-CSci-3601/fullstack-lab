import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatCardHarness } from '@angular/material/card/testing';

import { CompanyCardComponent } from './company-card.component';
import { inputBinding, signal } from '@angular/core';
import { Company } from '../company-list/company';

describe('CompanyCardComponent', () => {
  // Sometimes Material test harnesses are all that are asserted again, so no `component` usage directly.
  // In this case, it is fine to suppress.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let component: CompanyCardComponent;
  let fixture: ComponentFixture<CompanyCardComponent>;
  let loader: HarnessLoader;

  beforeEach(async () => {
    const company = signal<Company>({ _id: '1', count: 10, users: [] });

    await TestBed.configureTestingModule({
      imports: [CompanyCardComponent],
    });

    fixture = TestBed.createComponent(CompanyCardComponent, {
      bindings: [inputBinding('company', company)],
    });
    component = fixture.componentInstance;
    fixture.detectChanges();
    loader = TestbedHarnessEnvironment.loader(fixture);
  });

  it('should display the company name and employee count', async () => {
    const card = await loader.getHarness(MatCardHarness);

    expect(await card.getTitleText()).toBe('1');
    expect(await card.getSubtitleText()).toBe('(10 employees)');
  });
});
