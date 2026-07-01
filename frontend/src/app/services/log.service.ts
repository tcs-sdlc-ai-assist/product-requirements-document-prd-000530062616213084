import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { LogEntry, IngestLogRequest, LogQueryParams } from '../models/log.model';
import { PaginatedResponse } from '../models/paginated-response.model';

@Injectable({ providedIn: 'root' })
export class LogService {
  private readonly apiUrl: string = environment.apiUrl;
  private readonly basePath = '/api/v1/logs';

  constructor(private readonly http: HttpClient) {}

  getLogs(params: LogQueryParams): Observable<PaginatedResponse<LogEntry>> {
    let httpParams = new HttpParams();

    const paramMap: Record<string, string | number | undefined> = {
      page: params.page,
      pageSize: params.pageSize,
      userId: params.userId,
      action: params.action,
      status: params.status,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder
    };

    for (const [key, value] of Object.entries(paramMap)) {
      if (value !== undefined && value !== null && value !== '') {
        httpParams = httpParams.set(key, String(value));
      }
    }

    return this.http.get<PaginatedResponse<LogEntry>>(
      `${this.apiUrl}${this.basePath}`,
      { params: httpParams }
    );
  }

  ingestLog(req: IngestLogRequest): Observable<{ logId: string }> {
    return this.http.post<{ logId: string }>(
      `${this.apiUrl}${this.basePath}/ingest`,
      req
    );
  }
}
