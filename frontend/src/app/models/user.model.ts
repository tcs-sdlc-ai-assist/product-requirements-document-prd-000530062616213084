export interface User {
  id: string;
  username: string;
  aadhaar: string;
  pan: string;
  city: string;
  country: string;
  education: string;
  isActive: boolean;
  role: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserRequest {
  username: string;
  password: string;
  aadhaar: string;
  pan: string;
  city: string;
  country: string;
  education: string;
  role: string;
}

export interface UpdateProfileRequest {
  aadhaar: string;
  pan: string;
  city: string;
  country: string;
  education: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface UpdateUserRequest {
  username: string;
  aadhaar: string;
  pan: string;
  city: string;
  country: string;
  education: string;
  role: string;
}
