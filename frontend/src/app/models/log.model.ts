export interface LogEntry {
  id: string;
  userId: string;
  action: string;
  timestamp: string;
  status: string;
  details: string;
}

export interface IngestLogRequest {
  userId: string;
  action: string;
  timestamp: string;
  status: string;
  details?: string;
}

export interface LogQueryParams {
  page?: number;
  pageSize?: number;
  userId?: string;
  action?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: string;
}
