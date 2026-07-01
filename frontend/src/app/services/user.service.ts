import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { User, CreateUserRequest, UpdateUserRequest } from '../models/user.model';
import { PaginatedResponse } from '../models/paginated-response.model';

export interface UserListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: string;
  country?: string;
  education?: string;
  status?: string;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly apiUrl: string = environment.apiUrl;
  private readonly basePath = '/api/v1/users';

  constructor(private readonly http: HttpClient) {}

  listUsers(params: UserListParams): Observable<PaginatedResponse<User>> {
    let httpParams = new HttpParams();

    const paramMap: Record<string, string | number | undefined> = {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
      country: params.country,
      education: params.education,
      status: params.status
    };

    for (const [key, value] of Object.entries(paramMap)) {
      if (value !== undefined && value !== null && value !== '') {
        httpParams = httpParams.set(key, String(value));
      }
    }

    return this.http.get<PaginatedResponse<User>>(
      `${this.apiUrl}${this.basePath}`,
      { params: httpParams }
    );
  }

  getUser(id: string): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}${this.basePath}/${id}`);
  }

  createUser(req: CreateUserRequest): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}${this.basePath}`, req);
  }

  updateUser(id: string, req: UpdateUserRequest): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}${this.basePath}/${id}`, req);
  }

  deactivateUser(id: string): Observable<void> {
    return this.http.post<void>(
      `${this.apiUrl}${this.basePath}/${id}/deactivate`,
      {}
    );
  }

  activateUser(id: string): Observable<void> {
    return this.http.post<void>(
      `${this.apiUrl}${this.basePath}/${id}/activate`,
      {}
    );
  }
}
