import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { User, UpdateProfileRequest, ChangePasswordRequest } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly apiUrl: string = environment.apiUrl;
  private readonly basePath = '/api/v1/profile';

  constructor(private readonly http: HttpClient) {}

  getProfile(): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}${this.basePath}`);
  }

  updateProfile(req: UpdateProfileRequest): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}${this.basePath}`, req);
  }

  changePassword(req: ChangePasswordRequest): Observable<void> {
    return this.http.post<void>(
      `${this.apiUrl}${this.basePath}/password`,
      req
    );
  }
}
