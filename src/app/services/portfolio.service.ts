import { DOCUMENT } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { catchError, firstValueFrom, of } from 'rxjs';
import { PortfolioConfig } from '../models/portfolio.model';

@Injectable({ providedIn: 'root' })
export class PortfolioService {
  private readonly http = inject(HttpClient);
  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);
  private readonly document = inject(DOCUMENT);

  private readonly configSignal = signal<PortfolioConfig | null>(null);
  private readonly loadingSignal = signal<boolean>(true);
  private readonly errorSignal = signal<string | null>(null);

  readonly config = this.configSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  readonly profile = computed(() => this.configSignal()?.profile ?? null);
  readonly experience = computed(() => this.configSignal()?.experience ?? []);
  readonly projects = computed(() => this.configSignal()?.projects ?? []);
  readonly skills = computed(() => this.configSignal()?.skills ?? []);
  readonly coreCompetencies = computed(() => this.configSignal()?.coreCompetencies ?? []);
  readonly education = computed(() => this.configSignal()?.education ?? []);
  readonly softSkills = computed(() => this.configSignal()?.softSkills ?? []);

  async loadPortfolio(): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const customConfig = await firstValueFrom(
        this.http
          .get<PortfolioConfig>('assets/portfolio.config.json')
          .pipe(catchError(() => of(null))),
      );

      const resolved =
        customConfig ??
        (await firstValueFrom(this.http.get<PortfolioConfig>('assets/portfolio.default.json')));

      this.configSignal.set(resolved);
      this.applySeo(resolved);
    } catch {
      this.errorSignal.set('Unable to load portfolio configuration.');
    } finally {
      this.loadingSignal.set(false);
    }
  }

  private applySeo(data: PortfolioConfig): void {
    const { seo, profile } = data;
    const canonicalUrl = seo.url || 'https://deepak-devadiga.github.io/aboutme/';

    this.titleService.setTitle(seo.title);
    this.metaService.updateTag({ name: 'description', content: seo.description });
    this.metaService.updateTag({ name: 'keywords', content: seo.keywords.join(', ') });
    this.metaService.updateTag({ name: 'author', content: profile.name });

    // Open Graph
    this.metaService.updateTag({ property: 'og:type', content: 'profile' });
    this.metaService.updateTag({ property: 'og:title', content: seo.title });
    this.metaService.updateTag({ property: 'og:description', content: seo.description });
    this.metaService.updateTag({ property: 'og:url', content: canonicalUrl });

    // Canonical link
    let linkEl = this.document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!linkEl) {
      linkEl = this.document.createElement('link');
      linkEl.setAttribute('rel', 'canonical');
      this.document.head.appendChild(linkEl);
    }
    linkEl.setAttribute('href', canonicalUrl);

    // JSON-LD Structured Data (Person)
    const jsonLdId = 'portfolio-person-jsonld';
    let scriptEl = this.document.getElementById(jsonLdId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = this.document.createElement('script');
      scriptEl.id = jsonLdId;
      scriptEl.type = 'application/ld+json';
      this.document.head.appendChild(scriptEl);
    }

    scriptEl.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: profile.name,
      jobTitle: profile.headline,
      email: `mailto:${profile.email}`,
      telephone: profile.phone,
      url: canonicalUrl,
      sameAs: profile.socials.filter((s) => s.url.startsWith('http')).map((s) => s.url),
      knowsAbout: data.coreCompetencies,
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Bengaluru',
        addressCountry: 'IN',
      },
    });
  }
}
