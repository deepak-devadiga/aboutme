import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  HostListener,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RevealDirective } from './directives/reveal.directive';
import { PortfolioService } from './services/portfolio.service';

export interface ExperienceDuration {
  years: number;
  months: number;
  days: number;
  compact: string;
  fullLabel: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RevealDirective],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit, OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly portfolio = inject(PortfolioService);

  private readonly careerStartDate = new Date(2015, 5, 15); // June 15, 2015 (month is 0-indexed)
  private scrollAnimFrame: number | null = null;
  private dailyTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly today = signal<Date>(new Date());
  protected readonly selectedDomain = signal<string>('All');
  protected readonly expandedExperienceId = signal<string | null>('robosoft-lead');
  protected readonly scrollProgress = signal<number>(0);
  protected readonly mobileMenuOpen = signal<boolean>(false);
  protected readonly copiedEmail = signal<boolean>(false);
  protected readonly playfulBoost = signal<boolean>(true);
  protected readonly emblemClicks = signal<number>(0);

  protected readonly experienceDuration = computed<ExperienceDuration>(() =>
    this.calculateDuration(this.careerStartDate, this.today()),
  );

  protected readonly domains = computed(() => {
    const unique = new Set(this.portfolio.projects().map((p) => p.domain));
    return ['All', ...Array.from(unique)];
  });

  protected readonly filteredProjects = computed(() => {
    const domain = this.selectedDomain();
    const list = this.portfolio.projects();
    if (domain === 'All') {
      return list;
    }
    return list.filter((item) => item.domain === domain);
  });

  protected readonly marqueeItems = computed(() => {
    const skills = this.portfolio.skills().flatMap((g) => g.items);
    const comps = this.portfolio.coreCompetencies().slice(0, 5);
    const combined = [...skills, ...comps];
    return [...combined, ...combined];
  });

  ngOnInit(): void {
    this.today.set(new Date());
    this.scheduleDailyUpdate();
  }

  private scheduleDailyUpdate(): void {
    if (this.dailyTimer) {
      clearTimeout(this.dailyTimer);
    }

    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2, 0);
    const msUntilNextDay = Math.max(1000, nextMidnight.getTime() - now.getTime());

    this.dailyTimer = setTimeout(() => {
      this.today.set(new Date());
      this.scheduleDailyUpdate();
    }, msUntilNextDay);
  }

  private calculateDuration(start: Date, end: Date): ExperienceDuration {
    const startNorm = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const endNorm = new Date(end.getFullYear(), end.getMonth(), end.getDate());

    if (endNorm < startNorm) {
      return {
        years: 0,
        months: 0,
        days: 0,
        compact: '0y 0m 0d',
        fullLabel: '0 Years, 0 Months, 0 Days',
      };
    }

    let years = endNorm.getFullYear() - startNorm.getFullYear();
    let months = endNorm.getMonth() - startNorm.getMonth();
    let days = endNorm.getDate() - startNorm.getDate();

    if (days < 0) {
      months -= 1;
      const prevMonthLastDay = new Date(endNorm.getFullYear(), endNorm.getMonth(), 0).getDate();
      days += prevMonthLastDay;
    }

    if (months < 0) {
      years -= 1;
      months += 12;
    }

    const yearWord = years === 1 ? 'Year' : 'Years';
    const monthWord = months === 1 ? 'Month' : 'Months';
    const dayWord = days === 1 ? 'Day' : 'Days';

    return {
      years,
      months,
      days,
      compact: `${years}y ${months}m ${days}d`,
      fullLabel: `${years} ${yearWord}, ${months} ${monthWord}, ${days} ${dayWord}`,
    };
  }

  @HostListener('window:scroll')
  protected onWindowScroll(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const doc = document.documentElement;
    const maxScroll = doc.scrollHeight - window.innerHeight;
    if (maxScroll <= 0) {
      this.scrollProgress.set(0);
      return;
    }
    const pct = Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100));
    this.scrollProgress.set(pct);
  }

  protected scrollToSection(event: Event, targetId: string): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const cleanId = targetId.replace(/^#/, '');
    const targetEl = document.getElementById(cleanId);
    if (!targetEl) return;

    event.preventDefault();
    this.closeMobileMenu();

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      targetEl.scrollIntoView({ behavior: 'auto' });
      return;
    }

    if (this.scrollAnimFrame !== null) {
      cancelAnimationFrame(this.scrollAnimFrame);
    }

    const headerOffset = 76;
    const startY = window.scrollY;
    const targetY = Math.max(
      0,
      targetEl.getBoundingClientRect().top + window.scrollY - headerOffset,
    );
    const distance = targetY - startY;
    const duration = 560;
    const startTime = performance.now();
    const easeInOutCubic = (t: number): number =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      window.scrollTo({
        top: startY + distance * easeInOutCubic(progress),
        behavior: 'auto',
      });

      if (progress < 1) {
        this.scrollAnimFrame = requestAnimationFrame(step);
      } else {
        this.scrollAnimFrame = null;
      }
    };

    this.scrollAnimFrame = requestAnimationFrame(step);
  }

  protected spinEmblem(): void {
    this.emblemClicks.update((n) => n + 1);
  }

  protected togglePlayfulBoost(): void {
    this.playfulBoost.update((v) => !v);
  }

  protected setDomain(domain: string): void {
    this.selectedDomain.set(domain);
  }

  protected toggleExperience(id: string): void {
    this.expandedExperienceId.update((current) => (current === id ? null : id));
  }

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((v) => !v);
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  protected async copyEmail(email: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(email);
      this.copiedEmail.set(true);
      setTimeout(() => this.copiedEmail.set(false), 2200);
    } catch {
      this.copiedEmail.set(false);
    }
  }

  ngOnDestroy(): void {
    if (this.dailyTimer) {
      clearTimeout(this.dailyTimer);
    }
    if (this.scrollAnimFrame !== null && isPlatformBrowser(this.platformId)) {
      cancelAnimationFrame(this.scrollAnimFrame);
    }
  }
}
