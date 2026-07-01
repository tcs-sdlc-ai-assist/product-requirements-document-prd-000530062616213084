import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormGroup,
  FormControl,
  Validators,
  AbstractControl,
  ValidationErrors
} from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { ProfileService } from '../../services/profile.service';
import { NotificationService } from '../../services/notification.service';
import { User, UpdateProfileRequest, ChangePasswordRequest } from '../../models/user.model';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit, OnDestroy {
  user: User | null = null;
  isEditing = false;
  isSubmittingProfile = false;
  isSubmittingPassword = false;
  showCurrentPassword = false;
  showNewPassword = false;
  showConfirmPassword = false;

  profileForm: FormGroup;
  passwordForm: FormGroup;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly profileService: ProfileService,
    private readonly notificationService: NotificationService
  ) {
    this.profileForm = new FormGroup({
      aadhaar: new FormControl('', [
        Validators.required,
        Validators.pattern(/^\d{12}$/)
      ]),
      pan: new FormControl('', [
        Validators.required,
        Validators.pattern(/^[A-Z]{5}\d{4}[A-Z]$/)
      ]),
      city: new FormControl('', [Validators.required]),
      country: new FormControl('', [Validators.required]),
      education: new FormControl('', [Validators.required])
    });

    this.passwordForm = new FormGroup(
      {
        currentPassword: new FormControl('', [Validators.required]),
        newPassword: new FormControl('', [
          Validators.required,
          Validators.minLength(8),
          Validators.pattern(
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/
          )
        ]),
        confirmPassword: new FormControl('', [Validators.required])
      },
      { validators: ProfileComponent.passwordMatchValidator }
    );
  }

  static passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const newPassword = control.get('newPassword');
    const confirmPassword = control.get('confirmPassword');
    if (!newPassword || !confirmPassword) {
      return null;
    }
    if (confirmPassword.value && newPassword.value !== confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }
    if (confirmPassword.errors && confirmPassword.errors['passwordMismatch']) {
      delete confirmPassword.errors['passwordMismatch'];
      if (Object.keys(confirmPassword.errors).length === 0) {
        confirmPassword.setErrors(null);
      }
    }
    return null;
  }

  get aadhaar(): FormControl {
    return this.profileForm.get('aadhaar') as FormControl;
  }

  get pan(): FormControl {
    return this.profileForm.get('pan') as FormControl;
  }

  get city(): FormControl {
    return this.profileForm.get('city') as FormControl;
  }

  get country(): FormControl {
    return this.profileForm.get('country') as FormControl;
  }

  get education(): FormControl {
    return this.profileForm.get('education') as FormControl;
  }

  get currentPassword(): FormControl {
    return this.passwordForm.get('currentPassword') as FormControl;
  }

  get newPassword(): FormControl {
    return this.passwordForm.get('newPassword') as FormControl;
  }

  get confirmPassword(): FormControl {
    return this.passwordForm.get('confirmPassword') as FormControl;
  }

  ngOnInit(): void {
    this.loadProfile();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  toggleEdit(): void {
    this.isEditing = !this.isEditing;
    if (this.isEditing && this.user) {
      this.profileForm.patchValue({
        aadhaar: this.user.aadhaar,
        pan: this.user.pan,
        city: this.user.city,
        country: this.user.country,
        education: this.user.education
      });
    }
  }

  saveProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.isSubmittingProfile = true;

    const request: UpdateProfileRequest = {
      aadhaar: this.profileForm.value.aadhaar,
      pan: this.profileForm.value.pan,
      city: this.profileForm.value.city,
      country: this.profileForm.value.country,
      education: this.profileForm.value.education
    };

    this.profileService
      .updateProfile(request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updatedUser: User) => {
          this.user = updatedUser;
          this.isEditing = false;
          this.isSubmittingProfile = false;
          this.notificationService.success('Profile updated successfully');
        },
        error: (err: HttpErrorResponse) => {
          this.isSubmittingProfile = false;
          const message =
            err.error && typeof err.error.message === 'string'
              ? err.error.message
              : 'Failed to update profile. Please try again.';
          this.notificationService.error(message);
        }
      });
  }

  changePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.isSubmittingPassword = true;

    const request: ChangePasswordRequest = {
      currentPassword: this.passwordForm.value.currentPassword,
      newPassword: this.passwordForm.value.newPassword
    };

    this.profileService
      .changePassword(request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.isSubmittingPassword = false;
          this.passwordForm.reset();
          this.notificationService.success('Password changed successfully');
        },
        error: (err: HttpErrorResponse) => {
          this.isSubmittingPassword = false;
          const message =
            err.error && typeof err.error.message === 'string'
              ? err.error.message
              : 'Failed to change password. Please try again.';
          this.notificationService.error(message);
        }
      });
  }

  toggleCurrentPasswordVisibility(): void {
    this.showCurrentPassword = !this.showCurrentPassword;
  }

  toggleNewPasswordVisibility(): void {
    this.showNewPassword = !this.showNewPassword;
  }

  toggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  private loadProfile(): void {
    this.profileService
      .getProfile()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (user: User) => {
          this.user = user;
        },
        error: (err: HttpErrorResponse) => {
          const message =
            err.error && typeof err.error.message === 'string'
              ? err.error.message
              : 'Failed to load profile. Please try again.';
          this.notificationService.error(message);
        }
      });
  }
}
