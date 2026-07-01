import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormGroup,
  FormControl,
  Validators,
  AbstractControl
} from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { UserService } from '../../../services/user.service';
import { NotificationService } from '../../../services/notification.service';
import {
  CreateUserRequest,
  UpdateUserRequest
} from '../../../models/user.model';

@Component({
  selector: 'app-user-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './user-form.component.html',
  styleUrls: ['./user-form.component.css']
})
export class UserFormComponent implements OnInit, OnDestroy {
  isEditMode = false;
  userId: string | null = null;
  form!: FormGroup;
  isSubmitting = false;
  isLoading = false;

  readonly educationOptions: string[] = [
    'High School',
    "Bachelor's",
    "Master's",
    'PhD',
    'Other'
  ];

  readonly roleOptions: string[] = ['Admin', 'User'];

  private readonly destroy$ = new Subject<void>();

  private static readonly PASSWORD_PATTERN =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}$/;
  private static readonly AADHAAR_PATTERN = /^[0-9]{12}$/;
  private static readonly PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

  constructor(
    private readonly userService: UserService,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    private readonly notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.initForm();

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode = true;
      this.userId = id;
      this.loadUser(id);
    }
  }

  get username(): FormControl {
    return this.form.get('username') as FormControl;
  }

  get password(): FormControl {
    return this.form.get('password') as FormControl;
  }

  get aadhaar(): FormControl {
    return this.form.get('aadhaar') as FormControl;
  }

  get pan(): FormControl {
    return this.form.get('pan') as FormControl;
  }

  get city(): FormControl {
    return this.form.get('city') as FormControl;
  }

  get country(): FormControl {
    return this.form.get('country') as FormControl;
  }

  get education(): FormControl {
    return this.form.get('education') as FormControl;
  }

  get role(): FormControl {
    return this.form.get('role') as FormControl;
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;

    if (this.isEditMode && this.userId) {
      const updateReq: UpdateUserRequest & { password?: string } = {
        username: this.form.value.username,
        aadhaar: this.form.value.aadhaar,
        pan: this.form.value.pan,
        city: this.form.value.city,
        country: this.form.value.country,
        education: this.form.value.education,
        role: this.form.value.role
      };

      const passwordValue = this.form.value.password;
      if (passwordValue && passwordValue.trim().length > 0) {
        updateReq.password = passwordValue;
      }

      this.userService
        .updateUser(this.userId, updateReq)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.isSubmitting = false;
            this.notificationService.success('User updated successfully');
            this.router.navigate(['/users']);
          },
          error: (err: HttpErrorResponse) => {
            this.isSubmitting = false;
            const message =
              err.error?.detail ||
              err.error?.message ||
              'Failed to update user. Please try again.';
            this.notificationService.error(message);
          }
        });
    } else {
      const createReq: CreateUserRequest = {
        username: this.form.value.username,
        password: this.form.value.password,
        aadhaar: this.form.value.aadhaar,
        pan: this.form.value.pan,
        city: this.form.value.city,
        country: this.form.value.country,
        education: this.form.value.education,
        role: this.form.value.role
      };

      this.userService
        .createUser(createReq)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.isSubmitting = false;
            this.notificationService.success('User created successfully');
            this.router.navigate(['/users']);
          },
          error: (err: HttpErrorResponse) => {
            this.isSubmitting = false;
            const message =
              err.error?.detail ||
              err.error?.message ||
              'Failed to create user. Please try again.';
            this.notificationService.error(message);
          }
        });
    }
  }

  onCancel(): void {
    this.router.navigate(['/users']);
  }

  private initForm(): void {
    this.form = new FormGroup({
      username: new FormControl('', [
        Validators.required,
        Validators.minLength(3)
      ]),
      password: new FormControl('', [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern(UserFormComponent.PASSWORD_PATTERN)
      ]),
      aadhaar: new FormControl('', [
        Validators.required,
        Validators.pattern(UserFormComponent.AADHAAR_PATTERN)
      ]),
      pan: new FormControl('', [
        Validators.required,
        Validators.pattern(UserFormComponent.PAN_PATTERN)
      ]),
      city: new FormControl('', [Validators.required]),
      country: new FormControl('', [Validators.required]),
      education: new FormControl('', [Validators.required]),
      role: new FormControl('', [Validators.required])
    });
  }

  private loadUser(id: string): void {
    this.isLoading = true;

    this.userService
      .getUser(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (user) => {
          this.isLoading = false;

          this.form.patchValue({
            username: user.username,
            aadhaar: user.aadhaar,
            pan: user.pan,
            city: user.city,
            country: user.country,
            education: user.education,
            role: user.role
          });

          this.username.disable();

          const passwordControl = this.form.get('password') as AbstractControl;
          passwordControl.clearValidators();
          passwordControl.setValidators([
            Validators.minLength(8),
            Validators.pattern(UserFormComponent.PASSWORD_PATTERN)
          ]);
          passwordControl.updateValueAndValidity();
        },
        error: (err: HttpErrorResponse) => {
          this.isLoading = false;
          const message =
            err.error?.detail ||
            err.error?.message ||
            'Failed to load user data.';
          this.notificationService.error(message);
          this.router.navigate(['/users']);
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
