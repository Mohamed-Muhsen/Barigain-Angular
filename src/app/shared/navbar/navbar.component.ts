import {
  Component,
  OnInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  ElementRef,
  ViewChild,
  HostListener,
} from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ContactService } from '../../pages/contact/contact.service';
import { CartService } from '../../pages/cart/cart.service';
import { Observable, firstValueFrom } from 'rxjs';
import { distinctUntilChanged, map, take } from 'rxjs/operators';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavbarComponent implements OnInit {
  userName$!: Observable<string | null>;
  isLoggedIn$!: Observable<boolean>;
  itemCount$!: Observable<number>;

  dropdownOpen = false;
  sidebarOpen = false;
  showHistoryModal = false;

  messages: any[] = [];

  @ViewChild('userMenu') userMenuEl!: ElementRef<HTMLElement>;

  constructor(
    private auth: AuthService,
    private router: Router,
    private contactService: ContactService,
    private cartService: CartService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.userName$ = this.auth.user$.pipe(
      map((u) => {
        const fullName = `${u?.firstName || ''} ${u?.lastName || ''}`.trim();
        return u?.name || fullName || u?.email || null;
      }),
      distinctUntilChanged()
    );

    this.isLoggedIn$ = this.auth.user$.pipe(
      map((u) => !!u),
      distinctUntilChanged()
    );

    this.itemCount$ = this.cartService.itemCount$.pipe(distinctUntilChanged());
  }

  toggleDropdown(): void {
    this.dropdownOpen = !this.dropdownOpen;
    this.cdr.markForCheck();
  }

  closeDropdown(): void {
    this.dropdownOpen = false;
    this.cdr.markForCheck();
  }

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
    this.cdr.markForCheck();
  }

  closeSidebar(): void {
    this.sidebarOpen = false;
    this.cdr.markForCheck();
  }

  async openHistoryModal(): Promise<void> {
    this.dropdownOpen = false;
    this.sidebarOpen = false;
    this.showHistoryModal = true;
    this.cdr.markForCheck();

    const userId = this.auth.userId;

    if (!userId) {
      return;
    }

    try {
      const res = await firstValueFrom(
        this.contactService.getUserMessages(userId).pipe(take(1))
      );

      this.messages = res || [];
      this.cdr.markForCheck();

      if (!this.messages.length) {
        Swal.fire({
          title: 'No Messages Found 📭',
          text: 'You have not submitted any messages yet.',
          icon: 'info',
          background: '#f0f9ff',
          color: '#063b6f',
          confirmButtonColor: '#0784c9',
          confirmButtonText: 'Okay',
        });
      }
    } catch {
      Swal.fire({
        title: 'Error Fetching Messages ❌',
        text: 'Something went wrong while loading your messages.',
        icon: 'error',
        background: '#fff4f4',
        color: '#a30000',
        confirmButtonColor: '#d33',
        confirmButtonText: 'Try Again',
      });
    }
  }

  deleteMessage(id: number): void {
    Swal.fire({
      title: 'Are you sure? 🗑',
      text: 'This message will be permanently deleted.',
      icon: 'warning',
      background: '#fffdf4',
      color: '#7a4f01',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#667085',
      confirmButtonText: 'Yes, delete it!',
      cancelButtonText: 'Cancel',
    }).then((result) => {
      if (!result.isConfirmed) return;

      this.contactService
        .deleteUserMessage(id)
        .pipe(take(1))
        .subscribe({
          next: () => {
            this.messages = this.messages.filter((m) => m.id !== id);
            this.cdr.markForCheck();

            Swal.fire({
              title: 'Deleted! ✅',
              text: 'The message has been deleted successfully.',
              icon: 'success',
              background: '#f0fff5',
              color: '#14532d',
              confirmButtonColor: '#22c55e',
              confirmButtonText: 'Great!',
            });
          },
          error: () => {
            Swal.fire({
              title: 'Deletion Failed ❌',
              text: 'Could not delete the message. Please try again.',
              icon: 'error',
              background: '#fff4f4',
              color: '#a30000',
              confirmButtonColor: '#d33',
              confirmButtonText: 'Retry',
            });
          },
        });
    });
  }

  closeModal(): void {
    this.showHistoryModal = false;
    this.cdr.markForCheck();
  }

  logout(): void {
    this.dropdownOpen = false;
    this.sidebarOpen = false;
    this.showHistoryModal = false;

    this.auth.logout();
    this.router.navigate(['/auth']);
    this.cdr.markForCheck();
  }

  trackByMsg(_: number, m: any): number {
    return m.id;
  }

  @HostListener('document:click', ['$event'])
  onDocClick(e: MouseEvent): void {
    const target = e.target as HTMLElement;

    if (
      this.dropdownOpen &&
      this.userMenuEl &&
      !this.userMenuEl.nativeElement.contains(target)
    ) {
      this.dropdownOpen = false;
      this.cdr.markForCheck();
    }
  }

  @HostListener('document:keydown.escape')
  onEsc(): void {
    let changed = false;

    if (this.dropdownOpen) {
      this.dropdownOpen = false;
      changed = true;
    }

    if (this.sidebarOpen) {
      this.sidebarOpen = false;
      changed = true;
    }

    if (this.showHistoryModal) {
      this.showHistoryModal = false;
      changed = true;
    }

    if (changed) {
      this.cdr.markForCheck();
    }
  }
}